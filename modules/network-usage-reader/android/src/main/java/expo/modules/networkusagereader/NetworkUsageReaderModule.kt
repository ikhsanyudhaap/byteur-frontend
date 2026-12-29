package expo.modules.networkusagereader

import android.app.AppOpsManager
import android.app.usage.NetworkStats
import android.app.usage.NetworkStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.ConnectivityManager
import android.net.Uri
import android.os.Process
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.util.Calendar
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class NetworkUsageReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NetworkUsageReader")

    // AppOpsManager.checkOpNoThrow is a quick, synchronous state check —
    // safe on the JS thread, no NetworkStatsManager query involved. Called
    // on every Home-screen focus so a mid-session permission revoke (see
    // m1's acceptance criteria) is caught without needing getTodayTotals
    // to fail first.
    Function("hasUsageAccess") {
      val context = appContext.reactContext ?: return@Function false
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      val mode = appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName,
      )
      mode == AppOpsManager.MODE_ALLOWED
    }

    // querySummaryForDevice can take noticeably long on devices with a lot
    // of history, per Android's own docs ("apps should avoid calling this
    // on their main thread") — AsyncFunction dispatches off the JS thread
    // by default, unlike the synchronous Function above.
    AsyncFunction("getTodayTotals") {
      val calendar = Calendar.getInstance()
      calendar.set(Calendar.HOUR_OF_DAY, 0)
      calendar.set(Calendar.MINUTE, 0)
      calendar.set(Calendar.SECOND, 0)
      calendar.set(Calendar.MILLISECOND, 0)
      val startOfDay = calendar.timeInMillis
      val now = System.currentTimeMillis()

      queryTotalsForRange(startOfDay, now)
    }

    // Same query, arbitrary range — m2's history backfill calls this once
    // per missing day (startOfThatDay, startOfNextDay) rather than needing
    // a separate "historical totals" code path.
    AsyncFunction("getTotalsForRange") { startMillis: Double, endMillis: Double ->
      queryTotalsForRange(startMillis.toLong(), endMillis.toLong())
    }

    // m4: per-app breakdown with the foreground/background split that
    // actually matters for spyware-spotting — an app using data while not
    // in the foreground. querySummary (unlike querySummaryForDevice) walks
    // individual per-uid, per-state buckets.
    AsyncFunction("getPerAppUsageForRange") { startMillis: Double, endMillis: Double ->
      queryPerAppUsage(startMillis.toLong(), endMillis.toLong())
    }

    // RN's own Linking API can only open App Info for THIS app
    // (Linking.openSettings()) — opening it for a different package needs
    // the data URI set on the Intent directly, which Linking.sendIntent's
    // extras-only API can't express. Confirmed against React Native's own
    // docs before writing this rather than guessing at a Linking-only path.
    Function("openAppInfo") { packageName: String ->
      val context = appContext.reactContext ?: return@Function
      try {
        val intent = Intent(
          Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
          Uri.fromParts("package", packageName, null),
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      } catch (e: Exception) {
        // Package uninstalled between listing it and tapping it, or no
        // activity can handle the intent on this device — nothing to do.
      }
    }

    // m6: cross-reference a flagged app's own declared permissions.
    // AsyncFunction, not a synchronous Function — `getPackageInfo` is a
    // real cross-process Binder IPC call to the system PackageManager
    // service, not a free in-process lookup (same reasoning as
    // `getTodayTotals` above, which cites Android's own "apps should avoid
    // calling this on their main thread" docs). usePerAppUsage.ts calls
    // this once per flagged row — on a device with several background-
    // heavy apps, a synchronous version would block the JS thread for each
    // call in a row. Confirmed real risk in code review, not just a style
    // nit: this was the one native call in this module *not* already
    // following that convention.
    AsyncFunction("getSensitivePermissions") { packageName: String ->
      querySensitivePermissions(packageName)
    }

    // On Dispatchers.IO, not the queue every other AsyncFunction shares: a list asks for many icons
    // at once, and a usage query must not wait behind them.
    AsyncFunction("getAppIcon") Coroutine { packageName: String, sizePx: Int ->
      withContext(Dispatchers.IO) { renderAppIcon(packageName, sizePx) }
    }
  }

  private fun queryTotalsForRange(start: Long, end: Long): Map<String, Double> {
    val context = appContext.reactContext ?: return emptyTotals()
    // USAGE_STATS_SERVICE returns UsageStatsManager (app foreground-time
    // stats) — a different service entirely. NETWORK_STATS_SERVICE is the
    // one that returns NetworkStatsManager; mixing these up throws a
    // ClassCastException at runtime (caught on a real device build, not
    // by tsc/lint, since this line is plain Kotlin).
    val statsManager =
      context.getSystemService(Context.NETWORK_STATS_SERVICE) as NetworkStatsManager

    val mobileBucket = queryDeviceBucket(statsManager, ConnectivityManager.TYPE_MOBILE, start, end)
    val wifiBucket = queryDeviceBucket(statsManager, ConnectivityManager.TYPE_WIFI, start, end)

    return mapOf(
      "mobileRxBytes" to (mobileBucket?.rxBytes?.toDouble() ?: 0.0),
      "mobileTxBytes" to (mobileBucket?.txBytes?.toDouble() ?: 0.0),
      "wifiRxBytes" to (wifiBucket?.rxBytes?.toDouble() ?: 0.0),
      "wifiTxBytes" to (wifiBucket?.txBytes?.toDouble() ?: 0.0),
    )
  }

  // subscriberId=null queries aggregate usage across all mobile/Wi-Fi
  // networks without needing READ_PHONE_STATE (Android 10+ relaxed this
  // specifically so PACKAGE_USAGE_STATS-only callers can still get
  // aggregate totals). Returns null rather than throwing when Usage Access
  // isn't granted yet, or when there's simply no recorded data for the
  // window (e.g. first run before Android has written any buckets).
  private fun queryDeviceBucket(
    statsManager: NetworkStatsManager,
    networkType: Int,
    start: Long,
    end: Long,
  ): NetworkStats.Bucket? {
    return try {
      statsManager.querySummaryForDevice(networkType, null, start, end)
    } catch (e: Exception) {
      null
    }
  }

  // Maps a handful of sensitive Android permission constants to the short
  // category keys the JS side renders icons for — not every permission an
  // app might request, just the ones worth surfacing next to a background-
  // usage flag. Order matters for the returned list's own order (stable,
  // not insertion-order-of-the-manifest).
  private val SENSITIVE_PERMISSIONS = linkedMapOf(
    "location" to setOf(
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_BACKGROUND_LOCATION",
    ),
    "camera" to setOf("android.permission.CAMERA"),
    "microphone" to setOf("android.permission.RECORD_AUDIO"),
    "contacts" to setOf(
      "android.permission.READ_CONTACTS",
      "android.permission.WRITE_CONTACTS",
    ),
    "sms" to setOf(
      "android.permission.READ_SMS",
      "android.permission.SEND_SMS",
      "android.permission.RECEIVE_SMS",
    ),
    "call_log" to setOf(
      "android.permission.READ_CALL_LOG",
      "android.permission.WRITE_CALL_LOG",
      "android.permission.PROCESS_OUTGOING_CALLS",
    ),
  )

  // Only permissions the user actually GRANTED, not merely declared in the
  // manifest — `requestedPermissions` alone would also list a dangerous
  // permission the user denied at runtime, which would overstate what the
  // app can actually do and undermine the whole point of showing this.
  private fun querySensitivePermissions(packageName: String): List<String> {
    val context = appContext.reactContext ?: return emptyList()
    val packageInfo: PackageInfo = try {
      context.packageManager.getPackageInfo(packageName, PackageManager.GET_PERMISSIONS)
    } catch (e: Exception) {
      return emptyList()
    }

    val granted = HashSet<String>()
    val requested = packageInfo.requestedPermissions
    val flags = packageInfo.requestedPermissionsFlags
    if (requested != null && flags != null) {
      for (i in requested.indices) {
        if (flags[i] and PackageInfo.REQUESTED_PERMISSION_GRANTED != 0) {
          granted.add(requested[i])
        }
      }
    }

    return SENSITIVE_PERMISSIONS.filter { (_, permissions) -> permissions.any { it in granted } }.keys.toList()
  }

  // The app's launcher icon as a PNG data URI, drawn at the size it is shown at. Null if the app is
  // gone or its icon can't be drawn.
  private fun renderAppIcon(packageName: String, sizePx: Int): String? {
    val context = appContext.reactContext ?: return null
    return try {
      val icon = context.packageManager.getApplicationIcon(packageName)
      val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
      icon.setBounds(0, 0, sizePx, sizePx)
      icon.draw(Canvas(bitmap))
      val png = ByteArrayOutputStream()
      bitmap.compress(Bitmap.CompressFormat.PNG, 100, png)
      bitmap.recycle()
      "data:image/png;base64," + Base64.encodeToString(png.toByteArray(), Base64.NO_WRAP)
    } catch (e: Exception) {
      null
    }
  }

  private fun emptyTotals() = mapOf(
    "mobileRxBytes" to 0.0,
    "mobileTxBytes" to 0.0,
    "wifiRxBytes" to 0.0,
    "wifiTxBytes" to 0.0,
  )

  private class PerAppAccum {
    var mobileForeground = 0L
    var mobileBackground = 0L
    var wifiForeground = 0L
    var wifiBackground = 0L
  }

  private fun queryPerAppUsage(start: Long, end: Long): List<Map<String, Any?>> {
    val context = appContext.reactContext ?: return emptyList()
    val statsManager =
      context.getSystemService(Context.NETWORK_STATS_SERVICE) as NetworkStatsManager
    val packageManager = context.packageManager

    val perUid = HashMap<Int, PerAppAccum>()

    fun accumulate(networkType: Int, isWifi: Boolean) {
      try {
        statsManager.querySummary(networkType, null, start, end).use { stats ->
          val bucket = NetworkStats.Bucket()
          while (stats.hasNextBucket()) {
            stats.getNextBucket(bucket)
            // Special UIDs (removed apps, tethering, the system UID) have
            // no installed-package identity to resolve later — skip them
            // here rather than carry dead entries through to the JS side.
            if (bucket.uid < 0) continue
            val accum = perUid.getOrPut(bucket.uid) { PerAppAccum() }
            val bytes = bucket.rxBytes + bucket.txBytes
            val isForeground = bucket.state == NetworkStats.Bucket.STATE_FOREGROUND
            if (isWifi) {
              if (isForeground) accum.wifiForeground += bytes else accum.wifiBackground += bytes
            } else {
              if (isForeground) accum.mobileForeground += bytes else accum.mobileBackground += bytes
            }
          }
        }
      } catch (e: Exception) {
        // Usage Access not granted, or no data recorded for this window.
      }
    }

    accumulate(ConnectivityManager.TYPE_MOBILE, false)
    accumulate(ConnectivityManager.TYPE_WIFI, true)

    return perUid.mapNotNull { (uid, accum) ->
      // A UID can map to more than one package only in the rare shared-UID
      // case; the first is good enough for display/App-Info purposes here.
      val packageName = try {
        packageManager.getPackagesForUid(uid)?.firstOrNull()
      } catch (e: Exception) {
        null
      } ?: return@mapNotNull null

      val label = try {
        val appInfo = packageManager.getApplicationInfo(packageName, 0)
        packageManager.getApplicationLabel(appInfo).toString()
      } catch (e: Exception) {
        packageName
      }

      mapOf(
        "packageName" to packageName,
        "appLabel" to label,
        "mobileForegroundBytes" to accum.mobileForeground.toDouble(),
        "mobileBackgroundBytes" to accum.mobileBackground.toDouble(),
        "wifiForegroundBytes" to accum.wifiForeground.toDouble(),
        "wifiBackgroundBytes" to accum.wifiBackground.toDouble(),
      )
    }
  }
}
