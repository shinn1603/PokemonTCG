package com.pokevault.modules.order;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.pokevault.modules.storefront.StorefrontConfigService;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class InvoicePdfService {

    private final StorefrontConfigService storefrontConfigService;

    public InvoicePdfService(StorefrontConfigService storefrontConfigService) {
        this.storefrontConfigService = storefrontConfigService;
    }

    public byte[] generateInvoicePdf(Order order) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(15, 23, 42));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new Color(51, 65, 85));
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(30, 41, 59));
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(15, 23, 42));

            String storeName = asciiSafe(storefrontConfigService.getStoreName()).toUpperCase();
            Paragraph header = new Paragraph(storeName + " - INVOICE", titleFont);
            header.setSpacingAfter(4);
            doc.add(header);
            doc.add(new Paragraph(asciiSafe(storefrontConfigService.getStoreAddress()) + " | Hotline: " + storefrontConfigService.getHotline(), bodyFont));

            doc.add(new Paragraph("Order Code: " + order.getOrderCode(), subFont));
            doc.add(new Paragraph("Date: " + order.getCreatedAt().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")), bodyFont));
            doc.add(new Paragraph("Status: " + order.getStatus() + " | Payment: " + order.getPaymentMethod() + " (" + order.getPaymentStatus() + ")", bodyFont));
            doc.add(new Paragraph("Receiver: " + asciiSafe(order.getReceiverName()) + " - " + order.getReceiverPhone(), bodyFont));
            doc.add(new Paragraph("Address: " + asciiSafe(order.getShippingAddressFull()), bodyFont));
            doc.add(Chunk.NEWLINE);

            PdfPTable table = new PdfPTable(new float[]{4f, 2f, 1f, 2f, 2f});
            table.setWidthPercentage(100);
            addHeaderCell(table, "Product", boldFont);
            addHeaderCell(table, "SKU / Variant", boldFont);
            addHeaderCell(table, "Qty", boldFont);
            addHeaderCell(table, "Unit Price", boldFont);
            addHeaderCell(table, "Total", boldFont);

            NumberFormat nf = NumberFormat.getInstance(Locale.US);
            for (OrderItem item : order.getItems()) {
                table.addCell(new Phrase(asciiSafe(item.getProductName()), bodyFont));
                table.addCell(new Phrase(asciiSafe(item.getSku() + " (" + item.getVariantSummary() + ")"), bodyFont));
                table.addCell(new Phrase(String.valueOf(item.getQuantity()), bodyFont));
                table.addCell(new Phrase(nf.format(item.getUnitPrice().longValue()) + " VND", bodyFont));
                table.addCell(new Phrase(nf.format(item.getLineTotal().longValue()) + " VND", bodyFont));
            }
            doc.add(table);
            doc.add(Chunk.NEWLINE);

            doc.add(new Paragraph("Subtotal: " + nf.format(order.getSubtotal().longValue()) + " VND", bodyFont));
            if (order.getVoucherDiscount().longValue() > 0) {
                doc.add(new Paragraph("Voucher (" + order.getVoucherCode() + "): -" + nf.format(order.getVoucherDiscount().longValue()) + " VND", bodyFont));
            }
            if (order.getPointDiscount().longValue() > 0) {
                doc.add(new Paragraph("PokePoint (" + order.getPointsUsed() + " pts): -" + nf.format(order.getPointDiscount().longValue()) + " VND", bodyFont));
            }
            doc.add(new Paragraph("Shipping Fee: +" + nf.format(order.getShippingFee().longValue()) + " VND", bodyFont));
            if (order.getShippingDiscount().longValue() > 0) {
                doc.add(new Paragraph("Freeship Voucher: -" + nf.format(order.getShippingDiscount().longValue()) + " VND", bodyFont));
            }
            Paragraph total = new Paragraph("GRAND TOTAL: " + nf.format(order.getGrandTotal().longValue()) + " VND", titleFont);
            total.setSpacingBefore(6);
            doc.add(total);

            doc.add(Chunk.NEWLINE);
            doc.add(new Paragraph("TCG Packaging Guarantee: Sleeve + Toploader + Rigid Cardboard + Bubble Wrap.", bodyFont));
            doc.add(new Paragraph("Thank you for collecting with " + asciiSafe(storefrontConfigService.getStoreName()) + "!", bodyFont));
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Không thể tạo hóa đơn PDF", e);
        }
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(226, 232, 240));
        cell.setPadding(6);
        table.addCell(cell);
    }

    private String asciiSafe(String s) {
        if (s == null) return "";
        String norm = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace("đ", "d").replace("Đ", "D");
        return norm;
    }
}
