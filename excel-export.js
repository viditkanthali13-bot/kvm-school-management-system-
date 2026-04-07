// ============================================================
// excel-export.js — Excel Export Routes for KV Mandsaur Portal
// Add this to server.js using: require('./excel-export')(app, readDB);
// ============================================================

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

module.exports = function(app, readDB) {

  // Helper: Run Python script to generate Excel
  function generateExcel(scriptContent, outputFile) {
    const scriptPath = path.join(__dirname, 'temp_excel_script.py');
    fs.writeFileSync(scriptPath, scriptContent);
    try {
      execSync(`python "${scriptPath}"`, { timeout: 30000 });
      return true;
    } catch(e) {
      console.error('Excel generation error:', e.message);
      return false;
    } finally {
      if (fs.existsSync(scriptPath)) fs.unlinkSync(scriptPath);
    }
  }

  // ─── 1. Students List Excel ────────────────────────────────
  app.get('/api/export/students', (req, res) => {
    const students = readDB('students') || [];
    const outputFile = path.join(__dirname, 'temp_students.xlsx');
    const dataJson = JSON.stringify(students).replace(/'/g, "\\'");

    const script = `
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

data = json.loads(r'''${JSON.stringify(students)}''')

wb = Workbook()
ws = wb.active
ws.title = "Students List"

# School Header
ws.merge_cells('A1:H1')
ws['A1'] = 'PM SHRI Kendriya Vidyalaya Mandsaur'
ws['A1'].font = Font(bold=True, size=14, color='FFFFFF')
ws['A1'].fill = PatternFill('solid', start_color='1A237E')
ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[1].height = 30

ws.merge_cells('A2:H2')
ws['A2'] = 'Student Directory — Academic Year 2024-25'
ws['A2'].font = Font(bold=True, size=11, color='FFFFFF')
ws['A2'].fill = PatternFill('solid', start_color='283593')
ws['A2'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[2].height = 22

# Headers
headers = ['Roll No', 'Student Name', 'Class', 'Section', 'Gender', 'Parent Name', 'Contact', 'Date of Birth']
for col, h in enumerate(headers, 1):
    cell = ws.cell(row=3, column=col, value=h)
    cell.font = Font(bold=True, color='FFFFFF', size=10)
    cell.fill = PatternFill('solid', start_color='FF6F00')
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = Border(
        left=Side(style='thin'), right=Side(style='thin'),
        top=Side(style='thin'), bottom=Side(style='thin')
    )
ws.row_dimensions[3].height = 20

# Data
for i, s in enumerate(data):
    row = i + 4
    values = [s.get('rollNo',''), s.get('name',''), s.get('class',''), s.get('section',''), s.get('gender',''), s.get('parent',''), s.get('contact',''), s.get('dob','')]
    fill_color = 'F0F2F8' if i % 2 == 0 else 'FFFFFF'
    for col, val in enumerate(values, 1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.fill = PatternFill('solid', start_color=fill_color)
        cell.alignment = Alignment(horizontal='center' if col != 2 and col != 6 else 'left', vertical='center')
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
        cell.font = Font(size=9)
    ws.row_dimensions[row].height = 18

# Total row
total_row = len(data) + 4
ws.merge_cells(f'A{total_row}:F{total_row}')
ws[f'A{total_row}'] = f'Total Students: {len(data)}'
ws[f'A{total_row}'].font = Font(bold=True, size=10)
ws[f'A{total_row}'].fill = PatternFill('solid', start_color='E8EAF6')
ws[f'A{total_row}'].alignment = Alignment(horizontal='right')

# Column widths
widths = [8, 25, 8, 8, 10, 22, 14, 14]
for col, w in enumerate(widths, 1):
    ws.column_dimensions[get_column_letter(col)].width = w

wb.save(r'${outputFile}')
print("done")
`;

    if (generateExcel(script, outputFile)) {
      res.download(outputFile, `KVM_Students_${new Date().toISOString().split('T')[0]}.xlsx`, () => {
        if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
      });
    } else {
      res.status(500).json({ error: 'Excel generation failed' });
    }
  });

  // ─── 2. Monthly Attendance Excel ──────────────────────────
  app.get('/api/export/attendance', (req, res) => {
    const { month, year, class: cls, section } = req.query;
    const students = (readDB('students') || []).filter(s => (!cls || s.class === cls) && (!section || s.section === section));
    const attendance = readDB('attendance') || {};
    const outputFile = path.join(__dirname, 'temp_attendance.xlsx');

    const m = month || (new Date().getMonth() + 1);
    const y = year || new Date().getFullYear();

    const script = `
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
import calendar

students = json.loads(r'''${JSON.stringify(students)}''')
attendance = json.loads(r'''${JSON.stringify(attendance)}''')
month = int(${m})
year = int(${y})

wb = Workbook()
ws = wb.active
ws.title = f"Attendance {month}-{year}"

month_name = calendar.month_name[month]
days_in_month = calendar.monthrange(year, month)[1]

# Get working days (Mon-Sat)
working_days = [d for d in range(1, days_in_month+1) if calendar.weekday(year, month, d) != 6]

# Header
total_cols = len(working_days) + 5
ws.merge_cells(f'A1:{get_column_letter(total_cols)}1')
ws['A1'] = 'PM SHRI Kendriya Vidyalaya Mandsaur'
ws['A1'].font = Font(bold=True, size=14, color='FFFFFF')
ws['A1'].fill = PatternFill('solid', start_color='1A237E')
ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[1].height = 30

ws.merge_cells(f'A2:{get_column_letter(total_cols)}2')
cls_text = "${cls or 'All Classes'} - ${section or 'All Sections'}"
ws['A2'] = f'Monthly Attendance Register — {month_name} {year} | Class: ${cls or "All"}-${section or "All"}'
ws['A2'].font = Font(bold=True, size=11, color='FFFFFF')
ws['A2'].fill = PatternFill('solid', start_color='283593')
ws['A2'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[2].height = 22

# Column headers
header_row = 3
ws.cell(row=header_row, column=1, value='Roll No').font = Font(bold=True, color='FFFFFF', size=9)
ws.cell(row=header_row, column=2, value='Student Name').font = Font(bold=True, color='FFFFFF', size=9)

for col, day in enumerate(working_days, 3):
    cell = ws.cell(row=header_row, column=col, value=day)
    cell.font = Font(bold=True, color='FFFFFF', size=8)
    cell.fill = PatternFill('solid', start_color='FF6F00')
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))

present_col = len(working_days) + 3
absent_col = len(working_days) + 4
pct_col = len(working_days) + 5

for col in [1, 2]:
    cell = ws.cell(row=header_row, column=col)
    cell.fill = PatternFill('solid', start_color='FF6F00')
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))

for col, label in [(present_col, 'Present'), (absent_col, 'Absent'), (pct_col, '%')]:
    cell = ws.cell(row=header_row, column=col, value=label)
    cell.font = Font(bold=True, color='FFFFFF', size=9)
    cell.fill = PatternFill('solid', start_color='2E7D32')
    cell.alignment = Alignment(horizontal='center', vertical='center')
    cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))

ws.row_dimensions[header_row].height = 20

# Data rows
for i, s in enumerate(students):
    row = i + 4
    fill_color = 'F0F2F8' if i % 2 == 0 else 'FFFFFF'
    
    ws.cell(row=row, column=1, value=s.get('rollNo', '')).alignment = Alignment(horizontal='center')
    ws.cell(row=row, column=2, value=s.get('name', '')).alignment = Alignment(horizontal='left')
    
    present_count = 0
    absent_count = 0
    
    for col, day in enumerate(working_days, 3):
        date_str = f"{year}-{str(month).zfill(2)}-{str(day).zfill(2)}"
        day_data = attendance.get(date_str, {})
        status = day_data.get(s['id'], '')
        
        if status == 'present':
            display = 'P'
            bg = 'C8E6C9'
            present_count += 1
        elif status == 'absent':
            display = 'A'
            bg = 'FFCDD2'
            absent_count += 1
        elif status == 'late':
            display = 'L'
            bg = 'FFF9C4'
            present_count += 0.5
        else:
            display = '-'
            bg = fill_color
        
        cell = ws.cell(row=row, column=col, value=display)
        cell.fill = PatternFill('solid', start_color=bg)
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
        cell.font = Font(size=8, bold=(display in ['P','A','L']))
    
    total_marked = present_count + absent_count
    pct = round((present_count / total_marked * 100), 1) if total_marked > 0 else 0
    
    for col, val in [(1, s.get('rollNo','')), (2, s.get('name',''))]:
        cell = ws.cell(row=row, column=col)
        cell.fill = PatternFill('solid', start_color=fill_color)
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
        cell.font = Font(size=9)
    
    ws.cell(row=row, column=present_col, value=int(present_count)).fill = PatternFill('solid', start_color='E8F5E9')
    ws.cell(row=row, column=absent_col, value=absent_count).fill = PatternFill('solid', start_color='FFEBEE')
    pct_cell = ws.cell(row=row, column=pct_col, value=f'{pct}%')
    pct_cell.fill = PatternFill('solid', start_color='E8F5E9' if pct >= 75 else 'FFEBEE')
    pct_cell.font = Font(bold=True, color='2E7D32' if pct >= 75 else 'C62828', size=9)
    
    for col in [present_col, absent_col, pct_col]:
        ws.cell(row=row, column=col).alignment = Alignment(horizontal='center')
        ws.cell(row=row, column=col).border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
    
    ws.row_dimensions[row].height = 16

# Legend
legend_row = len(students) + 5
ws.cell(row=legend_row, column=1, value='Legend:').font = Font(bold=True, size=9)
for col, (label, color) in enumerate([('P = Present', 'C8E6C9'), ('A = Absent', 'FFCDD2'), ('L = Late', 'FFF9C4'), ('- = Not Marked', 'F0F2F8')], 2):
    cell = ws.cell(row=legend_row, column=col, value=label)
    cell.fill = PatternFill('solid', start_color=color)
    cell.font = Font(size=8)
    cell.alignment = Alignment(horizontal='center')

# Column widths
ws.column_dimensions['A'].width = 7
ws.column_dimensions['B'].width = 22
for col in range(3, len(working_days) + 3):
    ws.column_dimensions[get_column_letter(col)].width = 4
ws.column_dimensions[get_column_letter(present_col)].width = 8
ws.column_dimensions[get_column_letter(absent_col)].width = 8
ws.column_dimensions[get_column_letter(pct_col)].width = 8

# Freeze panes
ws.freeze_panes = 'C4'

wb.save(r'${outputFile}')
print("done")
`;

    if (generateExcel(script, outputFile)) {
      res.download(outputFile, `KVM_Attendance_${cls||'All'}_${section||'All'}_${m}-${y}.xlsx`, () => {
        if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
      });
    } else {
      res.status(500).json({ error: 'Excel generation failed' });
    }
  });

  // ─── 3. Student Attendance Report (Single Student) ────────
  app.get('/api/export/student-attendance/:id', (req, res) => {
    const studentId = req.params.id;
    const students = readDB('students') || [];
    const student = students.find(s => s.id === studentId);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const attendance = readDB('attendance') || {};
    const outputFile = path.join(__dirname, 'temp_student_att.xlsx');

    const script = `
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

student = json.loads(r'''${JSON.stringify(student)}''')
attendance = json.loads(r'''${JSON.stringify(attendance)}''')

wb = Workbook()
ws = wb.active
ws.title = "Attendance Report"

# Header
ws.merge_cells('A1:G1')
ws['A1'] = 'PM SHRI Kendriya Vidyalaya Mandsaur'
ws['A1'].font = Font(bold=True, size=14, color='FFFFFF')
ws['A1'].fill = PatternFill('solid', start_color='1A237E')
ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[1].height = 30

ws.merge_cells('A2:G2')
ws['A2'] = f"Individual Attendance Report — {student['name']} | Class {student['class']}-{student['section']}"
ws['A2'].font = Font(bold=True, size=11, color='FFFFFF')
ws['A2'].fill = PatternFill('solid', start_color='283593')
ws['A2'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[2].height = 22

# Student Info
info_data = [
    ('Student Name', student.get('name','')), ('Roll No', student.get('rollNo','')),
    ('Class', f"{student.get('class','')} - {student.get('section','')}"),
    ('Gender', student.get('gender','')), ('Parent Name', student.get('parent','')),
    ('Contact', student.get('contact','')),
]
for i, (label, value) in enumerate(info_data):
    row = 3 + (i // 2)
    col = 1 + (i % 2) * 3
    ws.cell(row=row, column=col, value=label).font = Font(bold=True, size=9, color='1A237E')
    ws.cell(row=row, column=col+1, value=value).font = Font(size=9)

# Column headers for attendance
header_row = 7
for col, h in enumerate(['Date', 'Day', 'Status', 'Month', 'Year', 'Remarks'], 1):
    cell = ws.cell(row=header_row, column=col, value=h)
    cell.font = Font(bold=True, color='FFFFFF', size=10)
    cell.fill = PatternFill('solid', start_color='FF6F00')
    cell.alignment = Alignment(horizontal='center')
    cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
ws.row_dimensions[header_row].height = 20

# Data
import datetime
days_map = {0:'Monday',1:'Tuesday',2:'Wednesday',3:'Thursday',4:'Friday',5:'Saturday',6:'Sunday'}
all_dates = sorted(attendance.keys())
present=0; absent=0; late=0; total=0

row = header_row + 1
for date_str in all_dates:
    day_data = attendance[date_str]
    if student['id'] not in day_data:
        continue
    status = day_data[student['id']]
    total += 1
    if status == 'present': present += 1; color='C8E6C9'; remark='Present'
    elif status == 'absent': absent += 1; color='FFCDD2'; remark='Absent'
    else: late += 1; color='FFF9C4'; remark='Late (counted as present)'
    
    try:
        d = datetime.datetime.strptime(date_str, '%Y-%m-%d')
        day_name = days_map[d.weekday()]
        month_name = d.strftime('%B')
        year_val = d.year
        display_date = d.strftime('%d/%m/%Y')
    except:
        day_name = ''; month_name = ''; year_val = ''; display_date = date_str
    
    fill = PatternFill('solid', start_color=color)
    values = [display_date, day_name, status.upper(), month_name, str(year_val), remark]
    for col, val in enumerate(values, 1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.fill = fill
        cell.alignment = Alignment(horizontal='center' if col != 6 else 'left', vertical='center')
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
        cell.font = Font(size=9)
    ws.row_dimensions[row].height = 16
    row += 1

# Summary
summary_row = row + 1
ws.merge_cells(f'A{summary_row}:F{summary_row}')
ws[f'A{summary_row}'] = 'ATTENDANCE SUMMARY'
ws[f'A{summary_row}'].font = Font(bold=True, size=11, color='FFFFFF')
ws[f'A{summary_row}'].fill = PatternFill('solid', start_color='1A237E')
ws[f'A{summary_row}'].alignment = Alignment(horizontal='center')
ws.row_dimensions[summary_row].height = 22

pct = round(present/total*100, 1) if total > 0 else 0
summary_data = [('Total Working Days', total), ('Present', present), ('Absent', absent), ('Late', late), ('Attendance %', f'{pct}%'), ('Status', 'GOOD' if pct >= 75 else 'SHORT ATTENDANCE')]
for i, (label, value) in enumerate(summary_data):
    sr = summary_row + 1 + i
    ws.cell(row=sr, column=1, value=label).font = Font(bold=True, size=10)
    val_cell = ws.cell(row=sr, column=2, value=str(value))
    val_cell.font = Font(bold=True, size=10, color='2E7D32' if label == 'Status' and pct >= 75 else 'C62828' if label == 'Status' else '000000')
    ws.row_dimensions[sr].height = 18

# Column widths
for col, w in enumerate([14, 12, 10, 12, 8, 25], 1):
    ws.column_dimensions[get_column_letter(col)].width = w

ws.freeze_panes = 'A8'
wb.save(r'${outputFile}')
print("done")
`;

    if (generateExcel(script, outputFile)) {
      res.download(outputFile, `KVM_${student.name}_Attendance.xlsx`, () => {
        if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
      });
    } else {
      res.status(500).json({ error: 'Excel generation failed' });
    }
  });

  // ─── 4. Exam Marks Excel ──────────────────────────────────
  app.get('/api/export/exammarks', (req, res) => {
    const { class: cls, section } = req.query;
    const exams = readDB('examMarks') || [];
    const students = (readDB('students') || []).filter(s => (!cls || s.class === cls) && (!section || s.section === section));
    const outputFile = path.join(__dirname, 'temp_marks.xlsx');

    const myExams = exams.filter(e => (!cls || e.class === cls) && (!section || e.section === section));

    const script = `
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

exams = json.loads(r'''${JSON.stringify(myExams)}''')
students = json.loads(r'''${JSON.stringify(students)}''')

def get_grade(pct):
    if pct >= 91: return 'A+'
    if pct >= 81: return 'A'
    if pct >= 71: return 'B+'
    if pct >= 61: return 'B'
    if pct >= 51: return 'C'
    if pct >= 41: return 'D'
    if pct >= 33: return 'E'
    return 'F'

wb = Workbook()

# Sheet for each exam
for exam in exams:
    ws = wb.create_sheet(title=f"{exam.get('subject','')[:15]} {exam.get('exam','')[:10]}")
    cls_label = f"Class {exam.get('class','')} - {exam.get('section','')}"
    
    ws.merge_cells('A1:G1')
    ws['A1'] = 'PM SHRI Kendriya Vidyalaya Mandsaur'
    ws['A1'].font = Font(bold=True, size=14, color='FFFFFF')
    ws['A1'].fill = PatternFill('solid', start_color='1A237E')
    ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
    ws.row_dimensions[1].height = 30

    ws.merge_cells('A2:G2')
    ws['A2'] = f"{exam.get('exam','')} — {exam.get('subject','')} | {cls_label} | Max Marks: {exam.get('maxMarks',100)}"
    ws['A2'].font = Font(bold=True, size=11, color='FFFFFF')
    ws['A2'].fill = PatternFill('solid', start_color='283593')
    ws['A2'].alignment = Alignment(horizontal='center', vertical='center')
    ws.row_dimensions[2].height = 22

    headers = ['Roll No', 'Student Name', 'Gender', 'Marks Obtained', f"Max ({exam.get('maxMarks',100)})", 'Percentage', 'Grade', 'Result']
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=3, column=col, value=h)
        cell.font = Font(bold=True, color='FFFFFF', size=10)
        cell.fill = PatternFill('solid', start_color='FF6F00')
        cell.alignment = Alignment(horizontal='center')
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
    ws.row_dimensions[3].height = 20

    exam_students = [s for s in students if s.get('class') == exam.get('class') and s.get('section') == exam.get('section')]
    marks_data = exam.get('marks', {})
    total_marks = 0; pass_count = 0; fail_count = 0; count = 0

    for i, s in enumerate(exam_students):
        row = i + 4
        fill_color = 'F0F2F8' if i % 2 == 0 else 'FFFFFF'
        m = marks_data.get(s['id'])
        max_m = exam.get('maxMarks', 100)
        
        if m is not None:
            pct = round(m / max_m * 100, 1)
            grade = get_grade(pct)
            result = 'PASS' if pct >= 33 else 'FAIL'
            total_marks += m; count += 1
            if pct >= 33: pass_count += 1
            else: fail_count += 1
            result_color = '2E7D32' if result == 'PASS' else 'C62828'
        else:
            pct = '-'; grade = '-'; result = 'Pending'; result_color = '666666'; m = 'Absent/NE'

        values = [s.get('rollNo',''), s.get('name',''), s.get('gender',''), m, max_m, f'{pct}%' if pct != '-' else '-', grade, result]
        for col, val in enumerate(values, 1):
            cell = ws.cell(row=row, column=col, value=val)
            cell.fill = PatternFill('solid', start_color=fill_color)
            cell.alignment = Alignment(horizontal='center' if col != 2 else 'left', vertical='center')
            cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
            cell.font = Font(size=9, bold=(col == 8), color=result_color if col == 8 else '000000')
        ws.row_dimensions[row].height = 17

    # Summary
    sum_row = len(exam_students) + 5
    ws.merge_cells(f'A{sum_row}:H{sum_row}')
    ws[f'A{sum_row}'] = 'CLASS SUMMARY'
    ws[f'A{sum_row}'].font = Font(bold=True, size=11, color='FFFFFF')
    ws[f'A{sum_row}'].fill = PatternFill('solid', start_color='1A237E')
    ws[f'A{sum_row}'].alignment = Alignment(horizontal='center')

    avg = round(total_marks/count, 1) if count > 0 else 0
    summary = [('Total Students', len(exam_students)), ('Appeared', count), ('Passed', pass_count), ('Failed', fail_count), ('Class Average', f'{avg}/{exam.get("maxMarks",100)}'), ('Pass %', f'{round(pass_count/count*100,1) if count>0 else 0}%')]
    for j, (label, value) in enumerate(summary):
        sr = sum_row + 1 + j
        ws.cell(row=sr, column=1, value=label).font = Font(bold=True, size=9)
        ws.cell(row=sr, column=2, value=str(value)).font = Font(size=9)

    for col, w in enumerate([8, 25, 10, 14, 10, 12, 8, 10], 1):
        ws.column_dimensions[get_column_letter(col)].width = w

# Summary sheet
if exams:
    del wb['Sheet']

wb.save(r'${outputFile}')
print("done")
`;

    if (generateExcel(script, outputFile)) {
      res.download(outputFile, `KVM_ExamMarks_Class${cls||'All'}_${section||'All'}.xlsx`, () => {
        if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
      });
    } else {
      res.status(500).json({ error: 'Excel generation failed' });
    }
  });

  // ─── 5. Faculty List Excel ─────────────────────────────────
  app.get('/api/export/teachers', (req, res) => {
    const teachers = readDB('teachers') || [];
    const outputFile = path.join(__dirname, 'temp_teachers.xlsx');

    const script = `
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

data = json.loads(r'''${JSON.stringify(teachers)}''')
wb = Workbook()
ws = wb.active
ws.title = "Faculty List"

ws.merge_cells('A1:G1')
ws['A1'] = 'PM SHRI Kendriya Vidyalaya Mandsaur — Faculty Directory'
ws['A1'].font = Font(bold=True, size=13, color='FFFFFF')
ws['A1'].fill = PatternFill('solid', start_color='1A237E')
ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[1].height = 30

headers = ['S.No', 'Teacher Name', 'Subject', 'Qualification', 'Experience', 'Contact', 'Class Incharge']
for col, h in enumerate(headers, 1):
    cell = ws.cell(row=2, column=col, value=h)
    cell.font = Font(bold=True, color='FFFFFF', size=10)
    cell.fill = PatternFill('solid', start_color='FF6F00')
    cell.alignment = Alignment(horizontal='center')
    cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
ws.row_dimensions[2].height = 20

for i, t in enumerate(data):
    row = i + 3
    fill_color = 'F0F2F8' if i % 2 == 0 else 'FFFFFF'
    values = [i+1, t.get('name',''), t.get('subject',''), t.get('qualification',''), t.get('exp',''), t.get('contact',''), t.get('classIncharge','')]
    for col, val in enumerate(values, 1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.fill = PatternFill('solid', start_color=fill_color)
        cell.alignment = Alignment(horizontal='center' if col != 2 and col != 4 else 'left', vertical='center')
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
        cell.font = Font(size=9)
    ws.row_dimensions[row].height = 18

for col, w in enumerate([6, 25, 16, 22, 12, 14, 14], 1):
    ws.column_dimensions[get_column_letter(col)].width = w

wb.save(r'${outputFile}')
print("done")
`;

    if (generateExcel(script, outputFile)) {
      res.download(outputFile, `KVM_Faculty_${new Date().toISOString().split('T')[0]}.xlsx`, () => {
        if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
      });
    } else {
      res.status(500).json({ error: 'Excel generation failed' });
    }
  });

  // ─── 6. Leaves Report Excel ───────────────────────────────
  app.get('/api/export/leaves', (req, res) => {
    const leaves = readDB('leaves') || [];
    const outputFile = path.join(__dirname, 'temp_leaves.xlsx');

    const script = `
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

data = json.loads(r'''${JSON.stringify(leaves)}''')
wb = Workbook()
ws = wb.active
ws.title = "Leave Report"

ws.merge_cells('A1:H1')
ws['A1'] = 'PM SHRI Kendriya Vidyalaya Mandsaur — Leave Register'
ws['A1'].font = Font(bold=True, size=13, color='FFFFFF')
ws['A1'].fill = PatternFill('solid', start_color='1A237E')
ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
ws.row_dimensions[1].height = 30

headers = ['S.No', 'Name', 'Type', 'Leave Type', 'From Date', 'To Date', 'Reason', 'Status']
for col, h in enumerate(headers, 1):
    cell = ws.cell(row=2, column=col, value=h)
    cell.font = Font(bold=True, color='FFFFFF', size=10)
    cell.fill = PatternFill('solid', start_color='FF6F00')
    cell.alignment = Alignment(horizontal='center')
    cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
ws.row_dimensions[2].height = 20

for i, l in enumerate(data):
    row = i + 3
    status = l.get('status','pending')
    fill_color = 'E8F5E9' if status == 'approved' else 'FFEBEE' if status == 'rejected' else 'FFF9C4'
    values = [i+1, l.get('name',''), l.get('type','').upper(), l.get('leaveType',''), l.get('fromDate',''), l.get('toDate',''), l.get('reason',''), status.upper()]
    for col, val in enumerate(values, 1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.fill = PatternFill('solid', start_color=fill_color)
        cell.alignment = Alignment(horizontal='center' if col not in [2,7] else 'left', vertical='center')
        cell.border = Border(left=Side(style='thin'), right=Side(style='thin'), top=Side(style='thin'), bottom=Side(style='thin'))
        cell.font = Font(size=9, bold=(col==8), color='2E7D32' if status=='approved' and col==8 else 'C62828' if status=='rejected' and col==8 else '000000')
    ws.row_dimensions[row].height = 18

for col, w in enumerate([6, 22, 10, 12, 12, 12, 30, 12], 1):
    ws.column_dimensions[get_column_letter(col)].width = w

wb.save(r'${outputFile}')
print("done")
`;

    if (generateExcel(script, outputFile)) {
      res.download(outputFile, `KVM_Leaves_${new Date().toISOString().split('T')[0]}.xlsx`, () => {
        if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
      });
    } else {
      res.status(500).json({ error: 'Excel generation failed' });
    }
  });

  console.log('✅ Excel Export routes loaded!');
};
