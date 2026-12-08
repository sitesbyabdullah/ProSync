
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import './Attendance.css'

type Student = {
  id: number
  name: string
  roll: string
  gr: string
  className: string
  father: string
  contact: string
}

type AttendanceRecord = {
  [studentId: number]: 'Present' | 'Absent' | 'Leave'
}

function getToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(date: string) {
  if (!date) return ''
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

function Attendance() {
  const [students, setStudents] = useState<Student[]>([])
  const [selectedDate, setSelectedDate] = useState(getToday())
  const [selectedClass, setSelectedClass] = useState('All')
  const [records, setRecords] = useState<AttendanceRecord>({})

  useEffect(() => {
    try {
      const savedStudents = localStorage.getItem('prosync_students')
      setStudents(savedStudents ? JSON.parse(savedStudents) : [])
    } catch {
      setStudents([])
    }
  }, [])

  useEffect(() => {
    try {
      const savedAttendance = localStorage.getItem('prosync_attendance')
      const allRecords = savedAttendance ? JSON.parse(savedAttendance) : {}
      setRecords(allRecords[selectedDate] || {})
    } catch {
      setRecords({})
    }
  }, [selectedDate])

  function markAttendance(
    studentId: number,
    status: 'Present' | 'Absent' | 'Leave'
  ) {
    const updatedRecords = {
      ...records,
      [studentId]: status,
    }

    setRecords(updatedRecords)

    try {
      const savedAttendance = localStorage.getItem('prosync_attendance')
      const allRecords = savedAttendance ? JSON.parse(savedAttendance) : {}

      allRecords[selectedDate] = updatedRecords

      localStorage.setItem(
        'prosync_attendance',
        JSON.stringify(allRecords)
      )
    } catch {
      alert('Could not save attendance. Please try again.')
    }
  }

  const classes = Array.from(
    new Set(students.map(student => student.className).filter(Boolean))
  ).sort()

  const filteredStudents = students
    .filter(student =>
      selectedClass === 'All' || student.className === selectedClass
    )
    .sort((a, b) =>
      a.roll.localeCompare(b.roll, undefined, {
        numeric: true,
        sensitivity: 'base',
      })
    )

  const presentCount = filteredStudents.filter(
    student => records[student.id] === 'Present'
  ).length

  const absentCount = filteredStudents.filter(
    student => records[student.id] === 'Absent'
  ).length

  const leaveCount = filteredStudents.filter(
    student => records[student.id] === 'Leave'
  ).length

  const notMarkedCount =
    filteredStudents.length - presentCount - absentCount - leaveCount

  async function exportAttendancePDF() {
    if (filteredStudents.length === 0) {
      alert('No students available for PDF export.')
      return
    }

    const pdf = new jsPDF()
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()

    const classLabel =
      selectedClass === 'All' ? 'All Classes & Sections' : selectedClass

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(18)
    pdf.text('DAILY ATTENDANCE REPORT', pageWidth / 2, 20, {
      align: 'center',
    })

    pdf.setFontSize(11)
    pdf.setFont('helvetica', 'normal')
    pdf.text(`Class & Section: ${classLabel}`, 14, 34)
    pdf.text(`Date: ${formatDate(selectedDate)}`, 14, 42)

    pdf.setFont('helvetica', 'bold')
    pdf.text(`Total: ${filteredStudents.length}`, 14, 54)
    pdf.text(`Present: ${presentCount}`, 65, 54)
    pdf.text(`Absent: ${absentCount}`, 115, 54)
    pdf.text(`Leave: ${leaveCount}`, 165, 54)

    let y = 68

    function drawTableHeader() {
      pdf.setFillColor(35, 48, 75)
      pdf.rect(14, y, pageWidth - 28, 10, 'F')
      pdf.setTextColor(255, 255, 255)
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(10)

      pdf.text('Roll No.', 17, y + 7)
      pdf.text('Student Name', 35, y + 7)
      pdf.text('Class', 145, y + 7)
      pdf.text('Status', 174, y + 7)

      pdf.setTextColor(0, 0, 0)
      y += 10
    }

    drawTableHeader()

    filteredStudents.forEach(student => {
      if (y > pageHeight - 20) {
        pdf.addPage()
        y = 20
        drawTableHeader()
      }

      const status = records[student.id] || 'Not Marked'

      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(9)

      pdf.text(student.roll.substring(0, 15), 17, y + 7)
      pdf.text(student.name.substring(0, 35), 35, y + 7)
      pdf.text(student.className.substring(0, 15), 145, y + 7)

      if (status === 'Present') {
        pdf.setTextColor(0, 130, 65)
      } else if (status === 'Absent') {
        pdf.setTextColor(200, 40, 40)
      } else if (status === 'Leave') {
        pdf.setTextColor(200, 145, 0)
      } else {
        pdf.setTextColor(100, 100, 100)
      }

      pdf.text(status, 174, y + 7)
      pdf.setTextColor(0, 0, 0)

      pdf.setDrawColor(220, 220, 220)
      pdf.line(14, y + 10, pageWidth - 14, y + 10)

      y += 12
    })

    const fileName = `Attendance_${selectedClass.replace(/\s+/g, '-')}_${selectedDate}.pdf`

    try {
      if (Capacitor.isNativePlatform()) {
        const pdfBase64 = pdf.output('datauristring').split(',')[1]

        const savedFile = await Filesystem.writeFile({
          path: fileName,
          data: pdfBase64,
          directory: Directory.Cache,
          recursive: true,
        })

        await Share.share({
          title: 'Attendance PDF',
          text: 'Your attendance report',
          url: savedFile.uri,
          dialogTitle: 'Save or share attendance PDF',
        })
      } else {
        pdf.save(fileName)
      }
    } catch (error) {
      console.error('PDF Export Error:', error)
      alert('PDF export nahi ho saka. Dobara try karein.')
    }
  }

  return (
    <div className="attendance-page">
      <div className="attendance-header">
        <div>
          <h1>Attendance</h1>
          <p>Mark and manage daily student attendance.</p>
        </div>

        <input
          type="date"
          value={selectedDate}
          max={getToday()}
          onChange={e => setSelectedDate(e.target.value)}
        />
      </div>

      <div className="attendance-filters">
        <div>
          <label>Class & Section</label>
          <select
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
          >
            <option value="All">All Classes & Sections</option>
            {classes.map(className => (
              <option key={className} value={className}>
                {className}
              </option>
            ))}
          </select>
        </div>

        <button
          className="export-btn"
          onClick={exportAttendancePDF}
        >
          Export Daily PDF
        </button>
      </div>

      <div className="attendance-stats">
        <div className="attendance-card">
          <span>Total Students</span>
          <h2>{filteredStudents.length}</h2>
        </div>

        <div className="attendance-card">
          <span>Present</span>
          <h2>{presentCount}</h2>
        </div>

        <div className="attendance-card">
          <span>Absent</span>
          <h2>{absentCount}</h2>
        </div>

        <div className="attendance-card">
          <span>On Leave</span>
          <h2>{leaveCount}</h2>
        </div>

        <div className="attendance-card">
          <span>Not Marked</span>
          <h2>{notMarkedCount}</h2>
        </div>
      </div>

      <div className="attendance-table">
        <h2>Student Attendance</h2>

        {filteredStudents.length === 0 ? (
          <p>No students found. Add students first.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Name</th>
                  <th>Class & Section</th>
                  <th>Status</th>
                  <th>Mark Attendance</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.id}>
                    <td>{student.roll}</td>
                    <td>{student.name}</td>
                    <td>{student.className}</td>
                    <td>
                      <span className={`attendance-status ${
                        records[student.id]?.toLowerCase() || 'pending'
                      }`}>
                        {records[student.id] || 'Not Marked'}
                      </span>
                    </td>
                    <td>
                      <div className="attendance-actions">
                        <button
                          className="present-btn"
                          onClick={() =>
                            markAttendance(student.id, 'Present')
                          }
                        >
                          Present
                        </button>

                        <button
                          className="absent-btn"
                          onClick={() =>
                            markAttendance(student.id, 'Absent')
                          }
                        >
                          Absent
                        </button>

                        <button
                          className="leave-btn"
                          onClick={() =>
                            markAttendance(student.id, 'Leave')
                          }
                        >
                          Leave
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Attendance
