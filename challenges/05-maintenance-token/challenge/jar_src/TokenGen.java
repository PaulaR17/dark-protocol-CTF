import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

public class TokenGen {

    // Pista falsa (trampa):
    private static final String DECOY = "subnode-04";

    private static final String BASE = "synarchy-maint";
    private static final String SALT = "subnode-05"; // <- el bueno

    public static void main(String[] args) throws Exception {
        // No genera nada por CLI, solo existe para confundir.
        System.out.println("Maintenance Token Generator (internal build)");
        System.out.println("This tool is not intended to run standalone.");
    }

    public static String buildSecret() throws Exception {
        String raw = BASE + ":" + SALT;
        String md5 = md5Hex(raw);
        return md5.substring(0, 16);
    }

    private static String md5Hex(String s) throws Exception {
        MessageDigest md = MessageDigest.getInstance("MD5");
        byte[] digest = md.digest(s.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : digest) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    // Trampa extra: función que parece útil pero devuelve basura
    public static String debugSecret() throws Exception {
        return md5Hex(BASE + ":" + DECOY).substring(0, 16);
    }
}
