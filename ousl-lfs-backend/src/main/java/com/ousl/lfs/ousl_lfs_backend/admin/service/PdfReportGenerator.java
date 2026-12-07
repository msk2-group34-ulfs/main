package com.ousl.lfs.ousl_lfs_backend.admin.service;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Lightweight, dependency-free PDF 1.4 document generator for ULFS reports.
 */
public final class PdfReportGenerator {

    private PdfReportGenerator() {}

    public static byte[] generateReportPdf(String title, String subtitle, List<String> lines) {
        List<List<String>> pages = new ArrayList<>();
        int maxLinesPerPage = 44;
        for (int i = 0; i < lines.size(); i += maxLinesPerPage) {
            pages.add(lines.subList(i, Math.min(i + maxLinesPerPage, lines.size())));
        }
        if (pages.isEmpty()) {
            pages.add(List.of("No records found for selected period."));
        }

        // Object layout:
        // 1 = Catalog, 2 = Pages, 3 = Font Helvetica, 4 = Font Helvetica-Bold
        // Then per page i: pageObj = 5 + 2*i, contentObj = 6 + 2*i
        int totalObjs = 4 + pages.size() * 2;
        List<byte[]> objects = new ArrayList<>(totalObjs);

        objects.add("<< /Type /Catalog /Pages 2 0 R >>".getBytes(StandardCharsets.US_ASCII));

        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pages.size(); i++) {
            if (i > 0) kids.append(' ');
            kids.append(5 + 2 * i).append(" 0 R");
        }
        objects.add(("<< /Type /Pages /Kids [" + kids + "] /Count " + pages.size() + " >>")
                .getBytes(StandardCharsets.US_ASCII));

        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>".getBytes(StandardCharsets.US_ASCII));
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>".getBytes(StandardCharsets.US_ASCII));

        for (int i = 0; i < pages.size(); i++) {
            int contentObjNum = 6 + 2 * i;
            String pageDict = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
                    "/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> " +
                    "/Contents " + contentObjNum + " 0 R >>";
            objects.add(pageDict.getBytes(StandardCharsets.US_ASCII));

            StringBuilder stream = new StringBuilder();
            stream.append("BT\n");
            stream.append("/F2 15 Tf\n45 795 Td\n(").append(escape(title)).append(") Tj\n");
            stream.append("/F1 10 Tf\n0 -18 Td\n(")
                    .append(escape(subtitle + "  |  Page " + (i + 1) + " of " + pages.size()))
                    .append(") Tj\n");
            stream.append("0 -22 Td\n/F1 9 Tf\n");

            for (String line : pages.get(i)) {
                String safe = line.length() > 96 ? line.substring(0, 93) + "..." : line;
                stream.append("(").append(escape(safe)).append(") Tj\n0 -15 Td\n");
            }
            stream.append("ET\n");

            byte[] contentBytes = stream.toString().getBytes(StandardCharsets.ISO_8859_1);
            String header = "<< /Length " + contentBytes.length + " >>\nstream\n";
            String footer = "\nendstream";
            ByteArrayOutputStream objBuf = new ByteArrayOutputStream();
            objBuf.writeBytes(header.getBytes(StandardCharsets.US_ASCII));
            objBuf.writeBytes(contentBytes);
            objBuf.writeBytes(footer.getBytes(StandardCharsets.US_ASCII));
            objects.add(objBuf.toByteArray());
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes("%PDF-1.4\n".getBytes(StandardCharsets.US_ASCII));

        int[] offsets = new int[objects.size() + 1];
        for (int idx = 0; idx < objects.size(); idx++) {
            offsets[idx + 1] = out.size();
            out.writeBytes(((idx + 1) + " 0 obj\n").getBytes(StandardCharsets.US_ASCII));
            out.writeBytes(objects.get(idx));
            out.writeBytes("\nendobj\n".getBytes(StandardCharsets.US_ASCII));
        }

        int xrefOffset = out.size();
        out.writeBytes(("xref\n0 " + (objects.size() + 1) + "\n").getBytes(StandardCharsets.US_ASCII));
        out.writeBytes("0000000000 65535 f \n".getBytes(StandardCharsets.US_ASCII));
        for (int i = 1; i <= objects.size(); i++) {
            out.writeBytes(String.format("%010d 00000 n \n", offsets[i]).getBytes(StandardCharsets.US_ASCII));
        }
        out.writeBytes(("trailer\n<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>\nstartxref\n" +
                xrefOffset + "\n%%EOF").getBytes(StandardCharsets.US_ASCII));

        return out.toByteArray();
    }

    private static String escape(String text) {
        if (text == null) return "";
        StringBuilder sb = new StringBuilder(text.length());
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '\\' || c == '(' || c == ')') {
                sb.append('\\').append(c);
            } else if (c >= 32 && c <= 126) {
                sb.append(c);
            } else {
                sb.append(' ');
            }
        }
        return sb.toString();
    }
}
