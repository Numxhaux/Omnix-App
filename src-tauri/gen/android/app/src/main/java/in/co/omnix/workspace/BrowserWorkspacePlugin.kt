package `in`.co.omnix.workspace

import android.app.Activity
import android.content.ActivityNotFoundException
import android.net.Uri
import android.widget.Toast
import androidx.annotation.Keep
import androidx.browser.customtabs.CustomTabsIntent
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin

@Keep
@TauriPlugin
class BrowserWorkspacePlugin(private val activity: Activity) : Plugin(activity) {
    @Keep
    @Command
    fun signIn(invoke: Invoke) {
        val main = activity as MainActivity
        val args = invoke.getArgs()
        val url = Uri.parse(args.getString("url"))
        val callbackScheme = Uri.parse(args.getString("callback")).scheme
        if (callbackScheme == null) {
            invoke.reject("Omnix callback scheme is missing.")
            return
        }
        main.runOnUiThread { main.signInWithChrome(url, callbackScheme, invoke) }
    }

    @Keep
    @Command
    fun openWorkspace(invoke: Invoke) {
        val url = Uri.parse(invoke.getArgs().getString("url"))
        activity.runOnUiThread {
            val tab = CustomTabsIntent.Builder().build()
            tab.intent.setPackage("com.android.chrome")
            try {
                tab.launchUrl(activity, url)
                invoke.resolve()
            } catch (_: ActivityNotFoundException) {
                tab.intent.setPackage(null)
                try {
                    tab.launchUrl(activity, url)
                    invoke.resolve()
                } catch (_: ActivityNotFoundException) {
                    val message = "Install or enable a browser to sign in to Omnix."
                    Toast.makeText(activity, message, Toast.LENGTH_LONG).show()
                    invoke.reject(message)
                }
            }
        }
    }
}
