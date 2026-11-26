package com.idse.beta.resume.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

/**
 * Reads the text of a CV (PDR-004 points 8-10). The file is checked (really a PDF, at most 2 MB and
 * 10 pages), its text is extracted in memory and the file is never saved. The text is shown to the user
 * before anything is sent to the model, so hidden text (for example white text with instructions)
 * becomes visible.
 */
@Component
class CvReader {

    /** The text of a PDF and its page count. */
    record CvText(String text, int pages) {
    }

    CvText read(byte[] file) {
        if (file == null || file.length == 0) {
            throw new InvalidResumeException("Choose a PDF file.");
        }
        if (file.length > ResumeRules.MAX_PDF_BYTES) {
            throw new InvalidResumeException("The file is larger than 2 MB.");
        }
        if (!startsWithPdfMarker(file)) {
            throw new InvalidResumeException("This file is not a PDF.");
        }
        try (PDDocument document = Loader.loadPDF(file)) {
            if (document.isEncrypted()) {
                throw new InvalidResumeException("This PDF is protected. Paste the text of your CV instead.");
            }
            int pages = document.getNumberOfPages();
            if (pages > ResumeRules.MAX_PDF_PAGES) {
                throw new InvalidResumeException("A CV can have at most " + ResumeRules.MAX_PDF_PAGES + " pages.");
            }
            String text = new PDFTextStripper().getText(document);
            if (text.strip().length() < ResumeRules.MIN_CV_CHARS) {
                throw new InvalidResumeException(
                        "We could not read text from this PDF (it may be a scan). Please paste the text of your CV instead.");
            }
            return new CvText(clean(text), pages);
        } catch (IOException e) {
            throw new InvalidResumeException("This file could not be read as a PDF.");
        }
    }

    /**
     * Cleans CV text (from a PDF or pasted): no control characters, no runs of blank lines, 100 to 20,000
     * characters. Returns what the user will see, confirm and send.
     */
    String clean(String raw) {
        String text = (raw == null ? "" : raw)
                .replaceAll("[\\p{Cc}&&[^\\n\\t]]", "")
                .replaceAll("[ \\t]+\\n", "\n")
                .replaceAll("\\n{3,}", "\n\n")
                .strip();
        if (text.length() < ResumeRules.MIN_CV_CHARS) {
            throw new InvalidResumeException("The text is too short to find skills in. Paste more of your CV.");
        }
        if (text.length() > ResumeRules.MAX_CV_CHARS) {
            throw new InvalidResumeException("The text is longer than 20,000 characters. Paste the part that lists your experience.");
        }
        return text;
    }

    private static boolean startsWithPdfMarker(byte[] file) {
        byte[] marker = "%PDF-".getBytes(StandardCharsets.US_ASCII);
        if (file.length < marker.length) {
            return false;
        }
        for (int i = 0; i < marker.length; i++) {
            if (file[i] != marker[i]) {
                return false;
            }
        }
        return true;
    }
}
