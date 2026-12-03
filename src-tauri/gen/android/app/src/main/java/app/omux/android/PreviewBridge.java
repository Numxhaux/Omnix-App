package app.omux.android;

import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;

/** Connects a phone-local browser socket to an explicitly shared Mac port over paired TLS. */
final class PreviewBridge implements Closeable {
    private final ServerSocket listener;
    private final List<Pairing> routes;
    private final int remotePort;
    private final ExecutorService workers = Executors.newFixedThreadPool(17);
    private final Semaphore slots = new Semaphore(8);
    private final Set<Socket> browsers = ConcurrentHashMap.newKeySet();
    private final Set<TerminalClient> tunnels = ConcurrentHashMap.newKeySet();

    PreviewBridge(List<Pairing> routes, int remotePort) throws IOException {
        this.routes = List.copyOf(routes);
        this.remotePort = remotePort;
        listener = new ServerSocket(0, 8, InetAddress.getByName("127.0.0.1"));
        workers.execute(this::accept);
    }

    String url() { return "http://127.0.0.1:" + listener.getLocalPort() + "/"; }

    private void accept() {
        try {
            while (!listener.isClosed()) {
                Socket browser = listener.accept();
                if (!slots.tryAcquire()) {
                    browser.close();
                    continue;
                }
                browsers.add(browser);
                if (listener.isClosed()) {
                    browser.close();
                    browsers.remove(browser);
                    break;
                }
                workers.execute(() -> relay(browser));
            }
        } catch (IOException | java.util.concurrent.RejectedExecutionException stopped) {
            // Closing the preview ends the accept loop.
        } finally {
            close();
        }
    }

    private void relay(Socket browser) {
        TerminalClient tunnel = null;
        try (browser) {
            for (Pairing route : routes) {
                var candidate = new TerminalClient();
                tunnels.add(candidate);
                try {
                    if (listener.isClosed()) { candidate.close(); tunnels.remove(candidate); return; }
                    candidate.connect(route);
                    candidate.openPreview(remotePort);
                    tunnel = candidate;
                    break;
                } catch (IOException | org.json.JSONException unavailable) {
                    candidate.close();
                    tunnels.remove(candidate);
                }
            }
            if (tunnel == null) return;
            TerminalClient connected = tunnel;
            workers.execute(() -> {
                try { copy(browser.getInputStream(), connected.previewOutput()); }
                catch (IOException closed) { /* The browser closed the request. */ }
                finally { connected.close(); }
            });
            copy(connected.previewInput(), browser.getOutputStream());
        } catch (IOException | java.util.concurrent.RejectedExecutionException closed) {
            // Either endpoint ended this browser connection.
        } finally {
            if (tunnel != null) {
                tunnel.close();
                tunnels.remove(tunnel);
            }
            browsers.remove(browser);
            slots.release();
        }
    }

    private static void copy(InputStream input, OutputStream output) throws IOException {
        byte[] buffer = new byte[16 * 1024];
        for (int count; (count = input.read(buffer)) != -1;) {
            output.write(buffer, 0, count);
            output.flush();
        }
    }

    @Override public void close() {
        try { listener.close(); } catch (IOException ignored) {}
        for (Socket browser : browsers) {
            try { browser.close(); } catch (IOException ignored) {}
        }
        for (TerminalClient tunnel : tunnels) tunnel.close();
        workers.shutdownNow();
    }
}
