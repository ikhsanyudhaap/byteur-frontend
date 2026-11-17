package expo.modules.networkusagereader

import android.app.AppOpsManager
import android.app.usage.NetworkStats
import android.app.usage.NetworkStatsManager
import android.content.Context
import android.net.ConnectivityManager
import android.os.Process
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Calendar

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
      val context = appContext.reactContext ?: return@AsyncFunction emptyTotals()
      // USAGE_STATS_SERVICE returns UsageStatsManager (app foreground-time
      // stats) — a different service entirely. NETWORK_STATS_SERVICE is the
      // one that returns NetworkStatsManager; mixing these up throws a
      // ClassCastException at runtime (caught on a real device build, not
      // by tsc/lint, since this line is plain Kotlin).
      val statsManager =
        context.getSystemService(Context.NETWORK_STATS_SERVICE) as NetworkStatsManager

      val calendar = Calendar.getInstance()
      calendar.set(Calendar.HOUR_OF_DAY, 0)
      calendar.set(Calendar.MINUTE, 0)
      calendar.set(Calendar.SECOND, 0)
      calendar.set(Calendar.MILLISECOND, 0)
      val startOfDay = calendar.timeInMillis
      val now = System.currentTimeMillis()

      val mobileBucket = queryDeviceBucket(statsManager, ConnectivityManager.TYPE_MOBILE, startOfDay, now)
      val wifiBucket = queryDeviceBucket(statsManager, ConnectivityManager.TYPE_WIFI, startOfDay, now)

      mapOf(
        "mobileRxBytes" to (mobileBucket?.rxBytes?.toDouble() ?: 0.0),
        "mobileTxBytes" to (mobileBucket?.txBytes?.toDouble() ?: 0.0),
        "wifiRxBytes" to (wifiBucket?.rxBytes?.toDouble() ?: 0.0),
        "wifiTxBytes" to (wifiBucket?.txBytes?.toDouble() ?: 0.0),
      )
    }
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

  private fun emptyTotals() = mapOf(
    "mobileRxBytes" to 0.0,
    "mobileTxBytes" to 0.0,
    "wifiRxBytes" to 0.0,
    "wifiTxBytes" to 0.0,
  )
}
