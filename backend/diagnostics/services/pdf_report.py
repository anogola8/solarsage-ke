import io
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def generate_pdf_report(session):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    styles = getSampleStyleSheet()
    
    # Custom Styles
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], textColor=colors.HexColor('#0b3d91'))
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], textColor=colors.gray)
    hazard_style = ParagraphStyle('Hazard', parent=styles['Normal'], textColor=colors.red, fontName='Helvetica-Bold')
    
    story.append(Paragraph("SolarSage KE — Diagnostic Report", title_style))
    story.append(Paragraph(f"Session ID: {session.id} | Date: {session.created_at.strftime('%Y-%m-%d %H:%M')}", subtitle_style))
    story.append(Spacer(1, 20))

    # Safety warning
    story.append(Paragraph("IMPORTANT SAFETY NOTICE", hazard_style))
    story.append(Paragraph("This is advisory information derived from a knowledge base. It does not replace a qualified solar technician. If you see burning, sparks, smoke, or a swollen battery, stop and contact a technician immediately.", styles['Normal']))
    story.append(Spacer(1, 20))

    # Ranked Diagnoses Table
    story.append(Paragraph("Ranked Possible Causes", styles['Heading2']))
    data = [["#", "Diagnosis", "Severity", "Confidence", "Rule ID", "Recommended Action"]]
    
    for idx, d in enumerate(session.ranked_diagnoses, start=1):
        conf = f"{int(d['confidence'] * 100)}%"
        action = d['action']
        if len(action) > 80:
            action = action[:77] + "..."
        data.append([str(idx), d['conclusion'].replace('_', ' ').title(), d['severity'].upper(), conf, d['rule_id'], action])

    table = Table(data, colWidths=[20, 110, 60, 60, 60, 220])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1f49b8')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8fafc')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.lightgrey),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ]))
    story.append(table)
    story.append(Spacer(1, 20))

    # Evidence Trace
    story.append(Paragraph("Forward Chaining Trace (Engine Reasoning)", styles['Heading2']))
    trace_style = ParagraphStyle('Trace', parent=styles['Normal'], fontName='Courier', fontSize=8, leading=10)
    for line in session.trace:
        story.append(Paragraph(line, trace_style))

    doc.build(story)
    buffer.seek(0)
    return buffer
