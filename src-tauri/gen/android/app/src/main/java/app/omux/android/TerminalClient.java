package app.omux.android;

import org.bouncycastle.tls.BasicTlsPSKIdentity;
import org.bouncycastle.tls.CipherSuite;
import org.bouncycastle.tls.PSKTlsClient;
import org.bouncycastle.tls.ProtocolVersion;
import org.bouncycastle.tls.TlsClientProtocol;
import org.bouncycastle.tls.crypto.impl.bc.BcTlsCrypto;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

final class TerminalClient implements Closeable {
    private static final int TIMEOUT_MS = 8000;
    private static final int FRAME_LIMIT = 1_048_576;
    private final Socket socket = new Socket();
    private InputStream input;
    private OutputStream output;

    record Terminal(String id, String title, String directory, boolean running, String activity, String attentionId,
                    boolean supportsAttachments, String codexAction) {
        String status() {
            if (!running) return "Exited";
            return switch (activity) {
                case "blocked" -> switch (codexAction) {
                    case "question" -> "Codex has a question";
                    case "permission" -> "Codex needs permission";
                    case "auth" -> "Codex needs sign-in";
                    default -> "Needs input";
                };
                case "done" -> "Finished";
                case "error" -> "Failed";
                case "working" -> "Working";
                default -> "Running";
            };
        }

        boolean inInbox() {
            return running && ("blocked".equals(activity) || "done".equals(activity) || "error".equals(activity));
        }
    }

    void connect(Pairing pairing) throws IOException {
        socket.connect(new InetSocketAddress(pairing.host(), pairing.port()), TIMEOUT_MS);
        socket.setSoTimeout(TIMEOUT_MS);
        socket.setTcpNoDelay(true);

        TlsClientProtocol tls = new TlsClientProtocol(socket.getInputStream(), socket.getOutputStream());
        tls.connect(new PSKTlsClient(new BcTlsCrypto(new SecureRandom()),
                new BasicTlsPSKIdentity("omux-mobile-v1", pairing.key())) {
            @Override
            protected ProtocolVersion[] getSupportedVersions() {
                return ProtocolVersion.TLSv12.only();
            }

            @Override
            protected int[] getSupportedCipherSuites() {
                return new int[] {CipherSuite.TLS_PSK_WITH_AES_128_GCM_SHA256};
            }
        });

        input = new BufferedInputStream(tls.getInputStream());
        output = tls.getOutputStream();
    }

    List<Integer> previewPorts() throws IOException, JSONException {
        var ports = request("list", null, null).optJSONArray("previewPorts");
        var result = new ArrayList<Integer>();
        if (ports != null) {
            for (int index = 0; index < ports.length(); index++) {
                int port = ports.optInt(index, 0);
                if (port > 0 && port <= 65535) result.add(port);
            }
        }
        return result;
    }

    void openPreview(int port) throws IOException, JSONException {
        request("previewOpen", null, null, null, null, null, port);
        socket.setSoTimeout(0);
    }

    InputStream previewInput() { return input; }
    OutputStream previewOutput() { return output; }

    List<Terminal> sessions() throws IOException, JSONException {
        JSONArray items = request("list", null, null).getJSONArray("sessions");
        List<Terminal> terminals = new ArrayList<>(items.length());
        for (int index = 0; index < items.length(); index++) {
            JSONObject item = items.getJSONObject(index);
            String title = item.getString("title");
            terminals.add(new Terminal(item.getString("id"), title.isEmpty() ? "Terminal" : title,
                    item.getString("directory"), item.getBoolean("isRunning"),
                    item.optString("activity", ""), item.optString("attentionID", ""),
                    item.optBoolean("supportsAttachments"), item.optString("codexAction", "")));
        }
        return terminals;
    }

    TerminalFrame screen(String id) throws IOException, JSONException {
        return TerminalFrame.decode(request("screen", id, null).getJSONObject("screen"));
    }

    void send(String id, String value) throws IOException, JSONException {
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        if (bytes.length == 0 || bytes.length > 65_536) {
            throw new Rejected("Terminal input must be between 1 and 65,536 bytes.");
        }
        request("input", id, Base64.getEncoder().encodeToString(bytes));
    }

    void attach(String terminal, String name, InputStream file) throws IOException, JSONException {
        final int limit = 16 * 1024 * 1024;
        byte[] buffer = new byte[256 * 1024];
        request("attachmentStart", terminal, null, null, null, name);
        try {
            int total = 0;
            for (int count; (count = file.read(buffer)) != -1; ) {
                if (count == 0) continue;
                if (total > limit - count) throw new Rejected("Choose a file up to 16 MB.");
                total += count;
                var bytes = java.util.Arrays.copyOf(buffer, count);
                request("attachmentChunk", terminal, Base64.getEncoder().encodeToString(bytes));
            }
        } catch (IOException | JSONException error) {
            try { request("attachmentCancel", terminal, null); } catch (IOException | JSONException ignored) {}
            throw error;
        }
        request("attachmentFinish", terminal, null);
    }

    private JSONObject request(String operation, String sessionId, String bytes) throws IOException, JSONException {
        return request(operation, sessionId, bytes, null, null);
    }

    void sendActionInput(String terminal, String attention, String value) throws IOException, JSONException {
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        if (bytes.length == 0 || bytes.length > 65_536) throw new Rejected("Enter up to 64 KiB.");
        request("input", terminal, Base64.getEncoder().encodeToString(bytes), attention, null);
    }

    void reply(String terminal, String attention, String replyId, String text) throws IOException, JSONException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        if (bytes.length == 0 || bytes.length > 65_536) throw new Rejected("Enter a reply of up to 64 KiB.");
        JSONObject response = request("reply", terminal, Base64.getEncoder().encodeToString(bytes), attention, replyId);
        if (!response.getBoolean("accepted")) throw new IOException("Reply receipt missing");
    }

    boolean wasAccepted(String terminal, String attention, String replyId) throws IOException, JSONException {
        return request("receipt", terminal, null, attention, replyId).getBoolean("accepted");
    }

    private JSONObject request(String operation, String sessionId, String bytes, String attentionId, String replyId)
            throws IOException, JSONException {
        return request(operation, sessionId, bytes, attentionId, replyId, null);
    }

    private JSONObject request(String operation, String sessionId, String bytes, String attentionId, String replyId,
                               String attachmentName) throws IOException, JSONException {
        return request(operation, sessionId, bytes, attentionId, replyId, attachmentName, 0);
    }

    private JSONObject request(String operation, String sessionId, String bytes, String attentionId, String replyId,
                               String attachmentName, int previewPort) throws IOException, JSONException {
        String id = UUID.randomUUID().toString();
        JSONObject request = new JSONObject().put("id", id).put("operation", operation)
                .put("sessionID", sessionId).put("bytes", bytes)
                .put("attentionID", attentionId).put("replyID", replyId).put("attachmentName", attachmentName);
        if ("screen".equals(operation)) request.put("includeAppearance", true);
        if (previewPort > 0) request.put("previewPort", previewPort);
        output.write((request + "\n").getBytes(StandardCharsets.UTF_8));
        output.flush();

        ByteArrayOutputStream frame = new ByteArrayOutputStream();
        for (int value; (value = input.read()) != '\n'; ) {
            if (value == -1) throw new EOFException();
            if (frame.size() == FRAME_LIMIT) throw new IOException("Reply too large");
            frame.write(value);
        }

        JSONObject reply = new JSONObject(new String(frame.toByteArray(), StandardCharsets.UTF_8));
        if (!id.equalsIgnoreCase(reply.getString("id"))) throw new IOException("Unexpected reply");
        if (reply.has("error")) throw new Rejected(reply.getString("error"));
        return reply;
    }

    @Override
    public void close() {
        try {
            socket.close();
        } catch (IOException ignored) {
            // Closing is best effort. The socket is never reused.
        }
    }

    static final class Rejected extends IOException {
        Rejected(String message) {
            super(message);
        }
    }
}
