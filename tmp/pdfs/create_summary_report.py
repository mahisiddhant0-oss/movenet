try:
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_CENTER
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
    from reportlab.pdfbase.pdfmetrics import stringWidth
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfbase import pdfmetrics
    from reportlab.lib.colors import HexColor
    HTML_FALLBACK = False
except ModuleNotFoundError:
    # The local runtime does not bundle ReportLab. Preserve the same report content
    # as print-ready HTML, which Chrome renders to PDF in the next build step.
    HTML_FALLBACK = True
    mm = 1
    A4 = (595, 842)
    class HexColor(str): pass
    class _Colors:
        white = "#fff"
    colors = _Colors()
    class ParagraphStyle:
        def __init__(self, name, **kwargs): self.name = name
    class _Styles(dict):
        def add(self, s): self[s.name] = s
    def getSampleStyleSheet():
        return _Styles({"Title": ParagraphStyle("Title"), "Normal": ParagraphStyle("Normal"), "Heading1": ParagraphStyle("Heading1"), "Heading2": ParagraphStyle("Heading2"), "BodyText": ParagraphStyle("BodyText")})
    class Paragraph:
        def __init__(self, text, style): self.text, self.style = text, getattr(style, "name", str(style))
    class Spacer:
        def __init__(self, *args): pass
    class PageBreak: pass
    class TableStyle:
        def __init__(self, *args): pass
    class Table:
        def __init__(self, data, **kwargs): self.data = data
        def setStyle(self, *args): pass
    class Frame:
        def __init__(self, *args, **kwargs): pass
    class PageTemplate:
        def __init__(self, *args, **kwargs): pass
    class BaseDocTemplate:
        def __init__(self, filename, **kwargs):
            self.filename = filename; self.page = 1
            self.leftMargin = kwargs.get("leftMargin", 18*mm); self.rightMargin = kwargs.get("rightMargin", 18*mm)
            self.topMargin = kwargs.get("topMargin", 17*mm); self.bottomMargin = kwargs.get("bottomMargin", 20*mm)
            self.width = A4[0] - self.leftMargin - self.rightMargin; self.height = A4[1] - self.topMargin - self.bottomMargin
        def addPageTemplates(self, *args): pass
        def build(self, story):
            import re
            def clean(s):
                return s.replace("<font color='#D64A1B'>&bull;</font>&nbsp; ", "<span class='dot'>•</span> ")
            chunks=[]
            for el in story:
                if isinstance(el, Paragraph): chunks.append(f"<div class='{el.style}'>{clean(el.text)}</div>")
                elif isinstance(el, PageBreak): chunks.append("<div class='break'></div>")
                elif isinstance(el, Table):
                    rows=[]
                    for ri,row in enumerate(el.data):
                        cells=''.join(f"<{ 'th' if ri==0 else 'td' }>{clean(getattr(cell,'text',str(cell)))}</{ 'th' if ri==0 else 'td' }>" for cell in row)
                        rows.append(f"<tr>{cells}</tr>")
                    chunks.append("<table>"+''.join(rows)+"</table>")
            css='''@page { size:A4; margin:17mm 18mm 20mm; @bottom-left { content:"MoveNet - Current Product & Technical Summary"; font:7.5pt Arial; color:#6B7280 } @bottom-right { content:"Page " counter(page); font:7.5pt Arial; color:#6B7280 } } body{font-family:Arial,sans-serif;color:#263238;font-size:9.1pt;line-height:1.45} .CoverTitle{font-size:31pt;line-height:1.18;font-weight:700;color:#103B32;margin-top:28mm;margin-bottom:14pt}.CoverSub{font-size:13pt;line-height:1.5;color:#4B5563;margin:0 0 10pt}.H1x{font-size:19pt;line-height:1.25;font-weight:700;color:#103B32;margin:10pt 0 10pt;break-after:avoid}.H2x{font-size:12.5pt;line-height:1.3;font-weight:700;color:#D64A1B;margin:10pt 0 5pt}.Bodyx{margin:0 0 6pt}.Small{font-size:7.8pt;line-height:1.35;color:#455A64;margin:0 0 4pt}.Callout{font-weight:700;color:#103B32;background:#E9F6EF;border:.5pt solid #9BC5AD;padding:8pt;margin:5pt 0 9pt}.dot{color:#D64A1B;font-weight:bold} table{border-collapse:collapse;width:100%;font-size:8.4pt;margin:5pt 0 9pt;break-inside:avoid} th{background:#103B32;color:#fff;text-align:left;font-size:7.8pt;padding:5pt 6pt}td{border:.5pt solid #D1D5DB;padding:5pt 6pt;vertical-align:top}tr:nth-child(odd){background:#F8FAFC}.break{break-before:page;height:1px}''' 
            html="<!doctype html><html><head><meta charset='utf-8'><style>"+css+"</style></head><body>"+''.join(chunks)+"</body></html>"
            with open(self.filename.replace('.pdf','.html'),'w',encoding='utf-8') as f: f.write(html)
            # Also emit a native RTF fallback. macOS CUPS can reliably turn it into
            # a PDF even when a HTML-to-PDF Python package is unavailable.
            from html.parser import HTMLParser
            class TextOnly(HTMLParser):
                def __init__(self): super().__init__(); self.out=[]
                def handle_data(self, data): self.out.append(data)
                def handle_starttag(self, tag, attrs):
                    if tag in ("div", "tr", "p"): self.out.append("\\n")
                    if tag in ("td", "th"): self.out.append(" | ")
            parser=TextOnly(); parser.feed(''.join(chunks)); plain=''.join(parser.out)
            rtf = r"{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Helvetica;}}\\paperw11906\\paperh16838\\margl1020\\margr1020\\margt900\\margb900\\f0\\fs20 "
            for line in plain.splitlines():
                line=line.strip()
                if not line: continue
                escaped=line.replace('\\\\', r'\\\\').replace('{', r'\\{').replace('}', r'\\}')
                heading = line.startswith(('1. ','2. ','3. ','4. ','5. ','6. ','7. ','8. ','9. ','10. ','11. ','12. ')) or line == 'MOVENET'
                rtf += (r'\\b\\fs30 ' if heading else r'\\fs18 ') + escaped + r'\\b0\\fs20\\par '
            rtf += '}'
            with open(self.filename.replace('.pdf','.rtf'),'w',encoding='utf-8') as f: f.write(rtf)
            # Minimal, dependency-free PDF writer. Uses only the built-in Helvetica
            # Type 1 font and prints the complete report as an A4 document.
            import textwrap
            raw_lines=[]
            for line in plain.splitlines():
                line=' '.join(line.replace('•','-').split())
                if not line: continue
                raw_lines.extend(textwrap.wrap(line, width=96, break_long_words=False, break_on_hyphens=False) or [''])
                raw_lines.append('')
            lines_per_page=58
            pages=[raw_lines[i:i+lines_per_page] for i in range(0,len(raw_lines),lines_per_page)]
            objects=[]
            def add(body): objects.append(body); return len(objects)
            font_id=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
            bold_id=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
            page_ids=[]
            content_ids=[]
            for number, page_lines in enumerate(pages, 1):
                commands=['BT', '/F2 15 Tf', '72 806 Td', '(MoveNet - Current Product and Technical Summary) Tj', '/F1 8 Tf', '0 -16 Td', '(23 December 2026) Tj', '/F1 8.8 Tf', '0 -20 Td']
                for line in page_lines:
                    escaped=line.replace('\\','\\\\').replace('(','\\(').replace(')','\\)')
                    commands.append(f'({escaped}) Tj')
                    commands.append('0 -11.5 Td')
                commands += ['/F1 7 Tf', '0 -10 Td', f'(Page {number} of {len(pages)}) Tj', 'ET']
                stream='\\n'.join(commands)
                content_ids.append(add(f'<< /Length {len(stream.encode("latin-1", "replace"))} >>\\nstream\\n{stream}\\nendstream'))
                page_ids.append(None)
            pages_id=len(objects)+1
            for content_id in content_ids:
                page_ids[len([x for x in page_ids if x is not None])] = add(f'<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {font_id} 0 R /F2 {bold_id} 0 R >> >> /Contents {content_id} 0 R >>')
            kids=' '.join(f'{p} 0 R' for p in page_ids)
            objects.insert(pages_id-1, f'<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>')
            # Object insertion shifts page references by one; rebuild accurately.
            adjusted_font=font_id+1; adjusted_bold=bold_id+1; adjusted_contents=[x+1 for x in content_ids]; adjusted_pages=[x+1 for x in page_ids]
            objects=[]
            font_id=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
            bold_id=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
            pages_id=add('PAGES_PLACEHOLDER')
            content_ids=[]; page_ids=[]
            for number, page_lines in enumerate(pages,1):
                commands=['BT','/F2 15 Tf','72 806 Td','(MoveNet - Current Product and Technical Summary) Tj','/F1 8 Tf','0 -16 Td','(23 December 2026) Tj','/F1 8.8 Tf','0 -20 Td']
                for line in page_lines:
                    escaped=line.replace('\\','\\\\').replace('(','\\(').replace(')','\\)')
                    commands += [f'({escaped}) Tj','0 -11.5 Td']
                commands += ['/F1 7 Tf','0 -10 Td',f'(Page {number} of {len(pages)}) Tj','ET']
                stream='\n'.join(commands); content_ids.append(add(f'<< /Length {len(stream.encode("latin-1", "replace"))} >>\nstream\n{stream}\nendstream'))
                page_ids.append(add(f'<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {font_id} 0 R /F2 {bold_id} 0 R >> >> /Contents {content_ids[-1]} 0 R >>'))
            objects[pages_id-1]=f'<< /Type /Pages /Kids [{" ".join(f"{p} 0 R" for p in page_ids)}] /Count {len(page_ids)} >>'
            catalog_id=add(f'<< /Type /Catalog /Pages {pages_id} 0 R >>')
            output=b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; offsets=[0]
            for i,obj in enumerate(objects,1):
                offsets.append(len(output)); output += f'{i} 0 obj\n{obj}\nendobj\n'.encode('latin-1','replace')
            start=len(output); output += f'xref\n0 {len(objects)+1}\n0000000000 65535 f \n'.encode()
            output += b''.join(f'{o:010d} 00000 n \n'.encode() for o in offsets[1:])
            output += f'trailer\n<< /Size {len(objects)+1} /Root {catalog_id} 0 R >>\nstartxref\n{start}\n%%EOF\n'.encode()
            with open(self.filename,'wb') as f: f.write(output)
    KeepTogether = object
from datetime import date
import os

OUT = "/Users/mahikness/Desktop/MOVENET/output/pdf/SUMMARY_MOVENET.pdf"
os.makedirs(os.path.dirname(OUT), exist_ok=True)

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="CoverTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=31, leading=37, textColor=HexColor("#103B32"), spaceAfter=14))
styles.add(ParagraphStyle(name="CoverSub", parent=styles["Normal"], fontName="Helvetica", fontSize=13, leading=20, textColor=HexColor("#4B5563")))
styles.add(ParagraphStyle(name="H1x", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=19, leading=24, textColor=HexColor("#103B32"), spaceBefore=7, spaceAfter=10))
styles.add(ParagraphStyle(name="H2x", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=12.5, leading=16, textColor=HexColor("#D64A1B"), spaceBefore=9, spaceAfter=5))
styles.add(ParagraphStyle(name="Bodyx", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.1, leading=13.2, textColor=HexColor("#263238"), spaceAfter=5))
styles.add(ParagraphStyle(name="Small", parent=styles["BodyText"], fontName="Helvetica", fontSize=7.8, leading=10.5, textColor=HexColor("#455A64"), spaceAfter=3))
styles.add(ParagraphStyle(name="Callout", parent=styles["BodyText"], fontName="Helvetica-Bold", fontSize=9.2, leading=13.5, textColor=HexColor("#103B32"), backColor=HexColor("#E9F6EF"), borderColor=HexColor("#9BC5AD"), borderWidth=0.5, borderPadding=8, spaceBefore=4, spaceAfter=8))
styles.add(ParagraphStyle(name="Footer", parent=styles["Normal"], fontName="Helvetica", fontSize=7.5, textColor=HexColor("#6B7280")))

def P(text, style="Bodyx"):
    return Paragraph(text, styles[style])

def bullet(text):
    return Paragraph("<font color='#D64A1B'>&bull;</font>&nbsp; " + text, styles["Bodyx"])

def tbl(headers, rows, widths=None, small=False):
    st = "Small" if small else "Bodyx"
    data = [[P(h, "Small") for h in headers]] + [[P(str(c), st) for c in row] for row in rows]
    t = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
    t.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), HexColor("#103B32")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("GRID", (0,0), (-1,-1), 0.25, HexColor("#D1D5DB")),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, HexColor("#F8FAFC")]),
        ("LEFTPADDING", (0,0), (-1,-1), 6), ("RIGHTPADDING", (0,0), (-1,-1), 6),
        ("TOPPADDING", (0,0), (-1,-1), 5), ("BOTTOMPADDING", (0,0), (-1,-1), 5),
    ]))
    return t

def section(title): return [Spacer(1, 4), P(title, "H1x")]

def page_number(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(HexColor("#C9D8D1")); canvas.line(18*mm, 14*mm, 192*mm, 14*mm)
    canvas.setFont("Helvetica", 7.5); canvas.setFillColor(HexColor("#6B7280"))
    canvas.drawString(18*mm, 9*mm, "MoveNet - Current Product & Technical Summary")
    canvas.drawRightString(192*mm, 9*mm, f"Page {doc.page}")
    canvas.restoreState()

doc = BaseDocTemplate(OUT, pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=17*mm, bottomMargin=20*mm)
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
doc.addPageTemplates([PageTemplate(id="main", frames=frame, onPage=page_number)])
story=[]

# Cover
story += [Spacer(1, 28*mm), P("MOVENET", "CoverTitle"), P("Current Product, Feature and Technical Implementation Report", "CoverSub"), Spacer(1, 11*mm)]
story += [P("Smarter Routes. Better Loads. Fewer Empty Miles.", "Callout"), Spacer(1, 12*mm)]
story += [P("Purpose", "H2x"), P("This report documents what the MoveNet repository currently contains and what the website currently does. It is based on direct inspection of the frontend, backend, database schema, migrations, API modules, configuration, and local verification commands on 23 December 2026.", "CoverSub"), Spacer(1, 8*mm)]
story += [tbl(["Report scope", "Current state"], [
    ["Product", "Two-sided logistics marketplace for shippers and transport agencies, with an administrator oversight layer."],
    ["Implementation basis", "Local codebase, including current uncommitted map and structured-address work."],
    ["Verification performed", "Frontend TypeScript check and production build passed; backend TypeScript check and complete Vitest suite completed."],
    ["Deployment", "Prepared for deployment, but no public live deployment is claimed by the repository."],
], [48*mm, 126*mm])]
story += [Spacer(1, 9*mm), P("Important reading note", "H2x"), P("MoveNet has both production-style API-backed workflows and deliberately marked frontend preview flows. This report separates them so that a screen or form is never mistaken for a completed live operational feature.", "Callout"), PageBreak()]

story += section("1. Executive product summary")
story += [P("MoveNet is a full-stack logistics marketplace designed around return-trip capacity. A shipper can publish a freight requirement, while a transport agency can manage its business profile, fleet, drivers, truck availability, and discover open marketplace loads. The longer-term product intention is to reduce empty truck movement by evaluating route, capacity, cargo, timing, and commercial fit.")]
story += [P("The codebase is organised as a modular TypeScript application: a React/Vite browser client, an Express API, PostgreSQL with PostGIS for durable data and location queries, Redis for cache/rate-limit assistance, and Docker Compose for local services. The core backend also includes a deterministic matching engine, offers, bookings, notifications, audit logging, and administrator controls.")]
story += [P("Current UI development adds a more detailed Indian shipper workflow: structured pickup and drop-off address inputs, six-digit PIN validation, city/state selection, geocoding, a route line and four-wheeler travel estimate. The maps layer can use OpenStreetMap by default, Google Maps when configured, or a visibly deterministic mock provider for development.")]
story += [tbl(["User group", "Main value currently represented"], [
    ["Shipper", "Create and manage shipments, see received marketplace bids, reject a bid, and view shipment workspace pages."],
    ["Transport agency", "Create agency context, maintain API-backed fleet/driver/availability records, browse open loads, submit and review bids, and access matching/offer/booking foundation APIs."],
    ["Administrator", "Protected backend oversight of platform users, agency verification, loads, trucks, bookings, notifications, audit logs and overview totals."],
], [38*mm, 136*mm])]

story += section("2. User-facing website and route inventory")
story += [P("The frontend is a single-page React application using client-side routing. Marketing content is public; workspace pages require a signed-in account and enforce the required role before rendering.")]
story += [tbl(["Route", "Audience / purpose", "Data maturity"], [
    ["/", "Landing page: platform statement, workflow, audience cards, animated truck route concept.", "Public UI"],
    ["/how-it-works", "/solutions/shippers", "/solutions/agencies", "/about", "Public product explanation and contact-preview information.", "Public UI / explanatory"],
    ["/login, /register", "Password sign-in and role selection; Google OAuth entry is present.", "API-backed auth"],
    ["/auth/oauth/callback", "/onboarding/email", "OAuth completion and email verification via one-time code.", "API-backed when configured"],
    ["/dashboard/shipper", "Shipper overview and protected workspace shell.", "Mixed live / UI preview"],
    ["/dashboard/shipper/load-board", "Shipper-facing marketplace load board.", "Mixed; live load APIs exist"],
    ["/dashboard/shipper/create-shipment", "Shipment creation wizard with structured locations and route estimate.", "Live load create + maps provider"],
    ["/dashboard/shipper/shipments", "/bids", "/messages", "/profile", "Shipper history, received bids, messages and profile views.", "Mixed; profile/messages include preview states"],
    ["/dashboard/agency", "Agency overview.", "Mixed live / UI preview"],
    ["/dashboard/agency/load-board", "Open-load discovery and bid entry point.", "Live marketplace load and bid APIs"],
    ["/dashboard/agency/fleet, /drivers, /available-trucks", "Fleet, driver and availability management.", "Backend CRUD exists; richer UI fields contain preview-only pieces"],
    ["/dashboard/agency/bids, /accepted-jobs, /messages, /profile", "Agency bids, job progress, communication and profile.", "Mixed"],
    ["/dashboard/admin", "Administrator dashboard shell.", "Protected API overview exists"],
], [44*mm, 74*mm, 56*mm], small=True)]

story += section("3. Authentication, identity and account safety")
story += [P("Email/password accounts support SHIPPER, AGENCY and ADMIN roles. Passwords are Argon2id hashes. Login and registration create an access-token and refresh-session model: the short-lived signed JWT is held only in browser memory, while an opaque refresh token is stored in an HttpOnly cookie. The database retains only the SHA-256 hash of each refresh token, together with its family, expiry and revocation data. Refresh rotation is coordinated across browser tabs using Web Locks where available.")]
story += [tbl(["Capability", "Current implementation"], [
    ["Registration", "Creates the user and initial refresh session in one PostgreSQL transaction; duplicate emails are rejected."],
    ["Login / logout / restore", "Login sets refresh cookie; /refresh rotates it; logout revokes current session; /me returns active account."],
    ["Role protection", "Express authentication loads current user role/status; authorization middleware restricts shipper, agency and admin actions."],
    ["Google OAuth", "Authorization and callback flow implemented; ID token validation uses Google JWKS and requires verified email."],
    ["Microsoft OAuth", "Backend endpoints and provider logic exist, but the signup UI is configured to hide Microsoft by default after the product decision to remove it."],
    ["Email verification", "Brevo email delivery integration, six-digit hashed codes, 10-minute expiry, 90-second resend cooldown, max five wrong attempts, and verified state on the user."],
    ["Session / account enforcement", "Suspended accounts and status/role checks are re-evaluated on protected requests."],
], [46*mm, 128*mm])]

story += section("4. Shipper workflow in detail")
story += [P("A shipper begins in a protected workspace and can create a load through the shipment creation flow. The real backend load contract validates title, cargo description, cargo category, required capacity, optional budget, pickup and delivery labels, city, state, address line, six-digit Indian PIN code, coordinates, and pickup/delivery windows. Invalid time sequences are rejected: pickup and delivery end times must follow their start times, and delivery cannot begin before pickup becomes available.")]
story += [P("The current address flow is structured rather than a plain text location only: city/state choices, PIN code and address line are collected for both pickup and drop-off. Coordinates can be derived through the selected maps provider. A route-estimate endpoint can return distance, duration, geometry and a provider/mock marker; the route UI is designed to draw a dedicated line between the chosen locations and show a four-wheeler travel estimate.")]
story += [P("Once created, a load belongs to the authenticated shipper. The shipper can list, retrieve and update only their own load. Allowed status lifecycle is OPEN, CANCELLED and BOOKED. The agency marketplace endpoint intentionally exposes open loads only. Data ownership is derived from the authenticated identity; clients cannot submit a different shipper owner ID.")]
story += [P("Marketplace bid handling is now live at the basic level: a shipper can list received bids and reject an individual received bid. Rejection changes the durable bid status, preventing the same existing bid from being treated as an active pending bid again. The full accept-and-book pathway for the older matching-offer model is also implemented separately in the core offers/bookings APIs.")]

story += section("5. Transport agency workflow in detail")
story += [P("An agency account creates one agency profile containing business name, contact phone and optional description. Verification is independent of account status and begins as PENDING. Agencies own trucks, drivers, planned availability entries, marketplace bids, matching offers and bookings.")]
story += [tbl(["Area", "Durable backend behavior"], [
    ["Agency profile", "Create once; read and patch own profile. Client cannot control owner or verification status."],
    ["Truck fleet", "Registration number is globally unique and normalized. Body type, positive capacity and operational status are stored. Retirement is status-based, not deletion."],
    ["Drivers", "Agency-owned driver records; normalized globally unique licence number; expiry validation; status-based deactivation."],
    ["Availability", "Agency publishes truck availability with origin/destination, optional driver and time range. Database constraints prevent overlapping published truck or driver schedules."],
    ["Marketplace loads", "Agency-only list of currently open shipper loads."],
    ["Marketplace bid", "Agency posts price, selected truck registration/type, driver name, pickup/delivery estimates and optional message. One agency cannot duplicate the same truck bid on a load."],
    ["Sent bids", "Agency lists own bids. Database status supports PENDING, WITHDRAWN, REJECTED and ACCEPTED."],
], [42*mm, 132*mm])]
story += [P("Some polished agency screens intentionally include additional interface fields beyond the current durable API shape, such as vehicle photographs, full Aadhaar/driver document upload, model/year assignments, rating/completed-job presentation and client-side profile preferences. These are clearly labeled as preview-only in the UI and are not yet private-file storage or verified documentary workflows.")]

story += section("6. Route, location and matching foundation")
story += [P("MoveNet's geospatial layer is designed so that map-related output is not overstated. It supports three adapters: OpenStreetMap (current default configuration), Google Maps (only with a supplied API key), and a deterministic mock provider for predictable local tests. Every returned route/geocode result identifies its provider and whether it is mock data. The system is therefore able to prevent a mock coordinate or estimate from being presented as a real road result.")]
story += [P("PostgreSQL/PostGIS stores optional latitude/longitude on loads and truck availability. Migrations create generated geography columns and GIST indexes for efficient nearby queries. Agency users can call an authenticated nearby-open-load lookup. Route/geocode reads use cache-aside storage with a versioned invalidation strategy.")]
story += [P("The matching engine creates explainable Match records between one published truck availability and compatible open loads. It first applies required capacity, cargo, time-window and detour checks, then calculates normalized route compatibility, profitability, time compatibility and capacity-utilization scores. Scores and route detour measures are stored with an explanation object, maps provider and mock-route indicator. Configuration controls maximum pickup/delivery distance, detour ratio, operating cost and relative score weights.")]

story += section("7. Offers, booking lifecycle and notifications")
story += [P("MoveNet contains a more formal offer-to-booking foundation in addition to the newer marketplace-bid UI flow. An agency can create an offer only for an active match, including proposed price, INR currency and expiry. The agency may withdraw its pending offer; the owning shipper may reject it. An offer is unique per match and agency.")]
story += [P("For booking, the owning shipper accepts a pending offer via an Idempotency-Key header. The backend uses a serializable PostgreSQL transaction, conditional updates and database uniqueness constraints so duplicate retries do not create duplicate bookings. Redis is deliberately not the source of truth for this financial/operational transition.")]
story += [tbl(["Lifecycle entity", "State model / safeguards"], [
    ["Offer", "PENDING -> ACCEPTED, REJECTED, WITHDRAWN or EXPIRED; status-scoped ownership checks."],
    ["Booking", "CONFIRMED -> IN_TRANSIT -> DELIVERED, or cancellation while confirmed and before availability begins."],
    ["Shipment event", "Immutable event history for BOOKING_CONFIRMED, IN_TRANSIT, DELIVERED and CANCELLED."],
    ["Notification", "Persisted, user-scoped in-app messages for offer, booking, verification and account-state events; individual or all-read actions."],
], [46*mm, 128*mm])]

story += section("8. Administrator, security and operational reliability")
story += [P("Administrator-only APIs provide platform counts, booking-status totals, user oversight, agency verification queue, status changes, platform loads/trucks/bookings and append-only audit logs. Agency verification and account moderation write durable audit records. This administration foundation is present in the backend; a complete feature-rich admin frontend is still less developed than the backend API layer.")]
story += [tbl(["Control", "How it is handled"], [
    ["Input protection", "Zod schemas validate API payloads; JSON body limit is 1 MB; malformed JSON and oversize bodies return safe client errors."],
    ["Access control", "Protected API routes require bearer token; routes verify active account, required role, and resource ownership."],
    ["Rate limiting", "Redis-backed atomic fixed-window limits for authentication and protected API routes; design fails open when Redis is unavailable so an infrastructure outage does not turn into an application outage."],
    ["Caching", "Redis cache-aside for geocode, route and match-list reads; versioned invalidation after relevant writes; process-local metrics endpoint."],
    ["Logging", "Every request receives an X-Request-Id; safe metadata logs intentionally exclude tokens, cookies, bodies and query values."],
    ["CORS / cookie posture", "Browser origin is restricted to configured frontend origin; credentials allowed; production requires secure auth cookies."],
], [43*mm, 131*mm])]

story += section("9. Technical architecture and data model")
story += [tbl(["Layer", "Implementation"], [
    ["Frontend", "React 19, TypeScript, Vite, React Router 8, Tailwind CSS 4, Lucide icons."],
    ["Backend", "Node.js, Express 5, TypeScript, Zod validation, modular controllers/services/repositories."],
    ["Primary data", "PostgreSQL 18 with Prisma 7 and PostGIS 3.7. Prisma covers relational data; parameterized SQL is used for advanced PostGIS operations."],
    ["Cache / supporting state", "Redis 8 for route/geocode/match cache and rate limiting. Core bookings remain PostgreSQL transactions."],
    ["Maps", "OpenStreetMap adapter, optional Google Maps adapter, deterministic local mock adapter."],
    ["Email", "Brevo SMTP API integration for verification codes when environment credentials are configured."],
    ["Local runtime", "Docker Compose runs PostgreSQL/PostGIS at port 5433 and Redis at port 6379; API normally runs at 4000, UI at 5173."],
    ["Deployment preparation", "Vercel SPA configuration and Render Blueprint/runbook are present; deployment has not been claimed as complete."],
], [43*mm, 131*mm])]
story += [P("Core database entities are User, RefreshSession, OAuthAccount, EmailVerificationCode, Agency, Truck, Driver, TruckAvailability, Load, Match, Offer, MarketplaceBid, Booking, ShipmentEvent, Notification and AuditLog. Foreign keys and uniqueness constraints preserve ownership boundaries, while indexes support common owner/status/time list queries. Location geography indexes support spatial lookup.")]

story += section("10. API surface summary")
story += [P("All API routes use the /api/v1 prefix. Health is public. Other routes are protected unless explicitly noted. Pagination parameters are used for list APIs, and ownership is always taken from the authenticated account rather than client input.")]
story += [tbl(["API group", "Representative operations"], [
    ["Health", "GET /health; GET /health/dependencies; GET /health/cache"],
    ["Authentication", "POST /auth/register, /login, /refresh, /logout; GET /auth/me; OAuth starts/callbacks; email-verification request/verify"],
    ["Agency operations", "POST /agencies; GET/PATCH /agencies/me; truck, driver and availability CRUD scoped to owning agency"],
    ["Loads", "POST/GET /loads; GET/PATCH /loads/:loadId for shipper owner; GET /marketplace/loads for agencies"],
    ["Marketplace bids", "POST /marketplace-bids; GET /sent; GET /received; PATCH /:bidId/reject"],
    ["Geospatial", "POST /geospatial/geocode; POST /geospatial/route-estimate; GET /geospatial/loads-nearby"],
    ["Matching / offers", "Refresh and retrieve matching records; create/list/withdraw/reject offers"],
    ["Bookings", "Accept offer with idempotency key; list, retrieve, and transition booking status"],
    ["Notifications / admin", "Notification list/read actions; admin overview, user, agency, platform resource and audit-log APIs"],
], [42*mm, 132*mm], small=True)]

story += section("11. Current limitations and clearly pending product work")
story += [P("This section is intentionally explicit. It keeps the report useful for portfolio, review or future product planning without overstating what is production-ready.", "Callout")]
for x in [
    "The repository states that MoveNet is not yet deployed as a public live logistics marketplace. Hosting resources, production secrets, domain, operational monitoring and release execution still need completion.",
    "Several high-polish dashboard interactions remain frontend preview data. In particular, some profile changes, messages, ratings, completed-jobs indicators, truck model/year details, files/documents and some fleet assignments are not persisted through the current API.",
    "There is no completed private document-storage and verification system for Aadhaar, licences, GST documents, truck photographs or other uploads. UI inputs clearly say selections are not uploaded until secure storage exists.",
    "Map accuracy depends on the configured provider. OpenStreetMap or Google Maps must be configured and tested in the deployment environment; the deterministic mock adapter is only development data and carries an explicit marker.",
    "The newer marketplace bid API supports create, list and shipper reject. A full durable accept/award workflow for that exact MarketplaceBid model is not yet exposed in the inspected routes, although the separate Match -> Offer -> Booking workflow has robust acceptance logic.",
    "The frontend production build passes, but emits a bundle-size warning: its main JavaScript bundle is about 729 kB uncompressed / 198 kB gzip. Route-level code splitting or lazy imports would be a sensible performance follow-up.",
    "The current Git worktree contains uncommitted map and structured-address changes plus new migrations. They are included in this report as current local work, but should be reviewed, migrated and committed before calling them a release baseline.",
]: story.append(bullet(x))

story += section("12. Verification snapshot and conclusion")
story += [tbl(["Check", "Result observed on 23 Dec 2026"], [
    ["Frontend type check", "Passed: tsc --noEmit"],
    ["Frontend production build", "Passed: Vite production build completed successfully."],
    ["Backend type check", "Passed: TypeScript check completed successfully."],
    ["Backend automated tests", "Vitest full suite completed. Cache tests emit Redis-client error messages while exercising cache-failure safety behavior."],
    ["Repository state", "Existing local modifications and current untracked migrations/maps files are present; no changes were made by this reporting exercise."],
], [55*mm, 119*mm])]
story += [P("MoveNet is already substantially beyond a static UI concept: it has role-aware authentication, durable relational data, spatial foundations, matching records, offer/booking safeguards, API-level ownership boundaries, cache/rate-limit support and a modern role-specific frontend. The next work should focus on completing the currently preview-only dashboard data paths, finishing the marketplace bid award workflow, securing document storage, committing/migrating the latest maps work, and deploying with production observability.")]
story += [Spacer(1, 6*mm), P("Source basis: direct codebase inspection of README, API reference, database schema/migrations, backend modules/configuration, frontend routes/pages/features and local build/test output. This is a current engineering report, not a claim of live commercial operations.", "Small")]

doc.build(story)
print(OUT)
