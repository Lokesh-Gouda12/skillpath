package com.skillpath.service;

import com.skillpath.web.ApiException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.xml.parsers.DocumentBuilderFactory;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

/** Pulls plain text out of an uploaded PDF, DOCX or TXT file. */
public final class ResumeReader {
    private static final int MAX_DOCX_XML_BYTES = 20 * 1024 * 1024; // protection against zip bombs

    private ResumeReader() {}

    public static String readText(String filename, byte[] data) {
        String name = filename == null ? "" : filename.toLowerCase();
        String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1) : "";
        try {
            return switch (ext) {
                case "pdf" -> readPdf(data);
                case "docx" -> readDocx(data);
                case "txt" -> new String(data, StandardCharsets.UTF_8);
                default -> throw ApiException.badRequest("Unsupported file type. Upload a PDF, DOCX or TXT file.");
            };
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiException.badRequest("Could not read this file. Is it corrupted or password protected?");
        }
    }

    private static String readPdf(byte[] data) throws IOException {
        try (PDDocument doc = PDDocument.load(new ByteArrayInputStream(data))) {
            return new PDFTextStripper().getText(doc);
        }
    }

    /** A .docx is a ZIP file; the text lives in word/document.xml inside <w:t> tags. */
    private static String readDocx(byte[] data) throws Exception {
        byte[] xml = null;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(data))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if (entry.getName().equals("word/document.xml")) {
                    xml = zip.readNBytes(MAX_DOCX_XML_BYTES);
                    break;
                }
            }
        }
        if (xml == null) throw new IOException("Not a Word document");

        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true); // blocks XML attacks
        Document doc = factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml));

        StringBuilder text = new StringBuilder();
        NodeList paragraphs = doc.getElementsByTagName("w:p");
        for (int i = 0; i < paragraphs.getLength(); i++) {
            NodeList runs = ((Element) paragraphs.item(i)).getElementsByTagName("w:t");
            for (int j = 0; j < runs.getLength(); j++) text.append(runs.item(j).getTextContent());
            text.append('\n');
        }
        return text.toString();
    }
}
