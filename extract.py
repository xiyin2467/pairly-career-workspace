import sys, io, zipfile
data = sys.stdin.buffer.read()
stream = io.BytesIO(data)
if data.startswith(b'%PDF'):
    from pypdf import PdfReader
    pdf = PdfReader(stream)
    text = '\n'.join((page.extract_text() or '') for page in pdf.pages[:60])
elif data.startswith(b'PK'):
    from docx import Document
    with zipfile.ZipFile(stream) as z:
        if sum(x.file_size for x in z.infolist()) > 40000000:
            raise ValueError()
    doc = Document(stream)
    text = '\n'.join([p.text for p in doc.paragraphs]+[' '.join(c.text for c in row.cells) for table in doc.tables for row in table.rows])
else:
    raise ValueError()
print(text[:60001])
