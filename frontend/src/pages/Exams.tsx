
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { jsPDF } from 'jspdf'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import './Exams.css'

type Student = {
  id: number
  name: string
  roll: string
  gr: string
  className: string
  father: string
  contact: string
}

type Result = {
  studentId: number
  name: string
  roll: string
  marks: string
  absent?: boolean
}

type Assessment = {
  id: number
  type: 'Class Test' | 'Exam'
  title: string
  term: string
  className: string
  subject: string
  date: string
  totalMarks: number
  results: Result[]
}

const PASS_PERCENTAGE = 33

function getGrade(percentage: number) {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B'
  if (percentage >= 60) return 'C'
  if (percentage >= PASS_PERCENTAGE) return 'D'
  return 'F'
}

function Exams() {
  const [students, setStudents] = useState<Student[]>([])
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [loaded, setLoaded] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [activeType, setActiveType] = useState<'Class Test' | 'Exam'>('Class Test')
  const [className, setClassName] = useState('')
  const [title, setTitle] = useState('')
  const [term, setTerm] = useState('Mid Term')
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [totalMarks, setTotalMarks] = useState('100')
  const [marks, setMarks] = useState<Record<number, string>>({})
  const [absentStudents, setAbsentStudents] = useState<Record<number, boolean>>({})

  useEffect(() => {
    try {
      const savedStudents = localStorage.getItem('prosync_students')
      const savedAssessments = localStorage.getItem('prosync_assessments')

      if (savedStudents) setStudents(JSON.parse(savedStudents))
      if (savedAssessments) setAssessments(JSON.parse(savedAssessments))
    } catch {
      console.error('Unable to load saved exam data.')
    }

    setLoaded(true)
  }, [])

  useEffect(() => {
    if (loaded) {
      localStorage.setItem('prosync_assessments', JSON.stringify(assessments))
    }
  }, [assessments, loaded])

  const classes = useMemo(
    () => Array.from(new Set(students.map(student => student.className))).sort(),
    [students]
  )

  const classStudents = students.filter(
    student => student.className === className
  )

  const maxMarks = Number(totalMarks)

  const enteredMarks = classStudents
    .filter(student => !absentStudents[student.id])
    .map(student => marks[student.id])
    .filter(value => value !== undefined && value.trim() !== '')
    .map(Number)
    .filter(value => Number.isFinite(value))

  const obtainedTotal = enteredMarks.reduce((sum, value) => sum + value, 0)

  const passCount = classStudents.filter(student => {
    const value = marks[student.id]

    return (
      !absentStudents[student.id] &&
      value !== undefined &&
      value.trim() !== '' &&
      maxMarks > 0 &&
      (Number(value) / maxMarks) * 100 >= PASS_PERCENTAGE
    )
  }).length

  const failCount = enteredMarks.length - passCount

  const absentCount = classStudents.filter(
    student => absentStudents[student.id]
  ).length

  const average = enteredMarks.length && maxMarks > 0
    ? enteredMarks.reduce(
        (sum, value) => sum + (value / maxMarks) * 100, 0
      ) / enteredMarks.length
    : 0

  function updateMark(studentId: number, value: string) {
    if (absentStudents[studentId]) return

    if (
      value !== '' &&
      (!/^\d*\.?\d*$/.test(value) || Number(value) > maxMarks)
    ) {
      return
    }

    setMarks(previous => ({
      ...previous,
      [studentId]: value,
    }))
  }

  function toggleAbsent(studentId: number) {
    setAbsentStudents(previous => {
      const next = { ...previous }

      if (next[studentId]) {
        delete next[studentId]
      } else {
        next[studentId] = true
      }

      return next
    })

    setMarks(previous => ({
      ...previous,
      [studentId]: '',
    }))
  }

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setSubject('')
    setMarks({})
    setAbsentStudents({})
    setTotalMarks('100')
    setDate(new Date().toISOString().split('T')[0])
    setTerm('Mid Term')
    setClassName('')
  }

  function saveAssessment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!classStudents.length) {
      alert('Please select a class containing students.')
      return
    }

    if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
      alert('Please enter valid total marks.')
      return
    }

    const incomplete = classStudents.some(student => {
      if (absentStudents[student.id]) return false

      const value = marks[student.id]
      return value === undefined || value.trim() === ''
    })

    if (incomplete) {
      alert('Please enter marks or mark A (Absent) for every student.')
      return
    }

    const newAssessment: Assessment = {
      id: editingId ?? Date.now(),
      type: activeType,
      title: title.trim(),
      term: activeType === 'Exam' ? term : '',
      className,
      subject: subject.trim(),
      date,
      totalMarks: maxMarks,
      results: classStudents.map(student => ({
        studentId: student.id,
        name: student.name,
        roll: student.roll,
        marks: absentStudents[student.id] ? '' : marks[student.id],
        absent: !!absentStudents[student.id],
      })),
    }

    if (editingId !== null) {
      setAssessments(previous =>
        previous.map(item => item.id === editingId ? newAssessment : item)
      )
      alert('Results updated successfully!')
    } else {
      setAssessments(previous => [newAssessment, ...previous])
      alert('Results saved successfully!')
    }
    resetForm()
  }

  async function exportPDF(assessment: Assessment) {
  const pdf = new jsPDF()

  const presentResults = assessment.results.filter(result => !result.absent)
  const percentages = presentResults.map(
    result => (Number(result.marks) / assessment.totalMarks) * 100
  )

  const passed = percentages.filter(
    value => value >= PASS_PERCENTAGE
  ).length

  const failed = percentages.length - passed
  const absent = assessment.results.filter(result => result.absent).length

  const averagePercentage = percentages.length
    ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length
    : 0

  pdf.setFontSize(20)
  pdf.text('PROSYNC - ACADEMIC RESULTS', 105, 18, { align: 'center' })

  pdf.setFontSize(11)
  pdf.text(`Assessment: ${assessment.title}`, 14, 32)
  pdf.text(`Type: ${assessment.type}`, 14, 40)
  pdf.text(`Class: ${assessment.className}`, 14, 48)
  pdf.text(`Subject: ${assessment.subject}`, 14, 56)
  pdf.text(`Date: ${assessment.date}`, 14, 64)

  if (assessment.type === 'Exam') {
    pdf.text(`Term: ${assessment.term}`, 14, 72)
  }

  const startY = assessment.type === 'Exam' ? 84 : 76

  pdf.setFontSize(10)
  pdf.text(`Total Marks: ${assessment.totalMarks}`, 14, startY)
  pdf.text(`Students: ${assessment.results.length}`, 65, startY)
  pdf.text(`Pass: ${passed}`, 115, startY)
  pdf.text(`Fail: ${failed}`, 150, startY)
  pdf.text(`Absent: ${absent}`, 14, startY + 9)
  pdf.text(`Class Average: ${averagePercentage.toFixed(2)}%`, 65, startY + 9)

  let y = startY + 23

  pdf.setFontSize(9)
  pdf.setFont('helvetica', 'bold')

  pdf.text('No.', 14, y)
  pdf.text('Student Name', 27, y)
  pdf.text('Roll No.', 95, y)
  pdf.text('Obtained', 125, y)
  pdf.text('Percentage', 150, y)
  pdf.text('Grade', 183, y)

  pdf.line(14, y + 2, 195, y + 2)
  y += 10

  pdf.setFont('helvetica', 'normal')

  assessment.results.forEach((result, index) => {
    if (y > 275) {
      pdf.addPage()
      y = 20
    }

    const isAbsent = !!result.absent
    const percentage = isAbsent
      ? null
      : (Number(result.marks) / assessment.totalMarks) * 100

    pdf.text(String(index + 1), 14, y)
    pdf.text(result.name.slice(0, 32), 27, y)
    pdf.text(result.roll, 95, y)

    pdf.text(
      isAbsent ? 'Absent' : `${result.marks}/${assessment.totalMarks}`,
      125,
      y
    )

    pdf.text(
      percentage === null ? '--' : `${percentage.toFixed(1)}%`,
      150,
      y
    )

    pdf.text(
      percentage === null ? '--' : getGrade(percentage),
      183,
      y
    )

    y += 9
  })

  const safeName = `${assessment.type}-${assessment.className}-${assessment.title}`
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/\s+/g, '-')

  const fileName = `${safeName}.pdf`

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
        title: 'ProSync Academic Results',
        text: 'Your examination results PDF',
        url: savedFile.uri,
        dialogTitle: 'Save or share PDF',
      })
    } else {
      pdf.save(fileName)
    }
  } catch (error) {
    console.error('PDF Export Error:', error)
    alert('PDF export nahi ho saka. Dobara try karein.')
  }
}

  function editAssessment(assessment: Assessment) {
    setEditingId(assessment.id)
    setActiveType(assessment.type)
    setClassName(assessment.className)
    setTitle(assessment.title)
    setTerm(assessment.term || 'Mid Term')
    setSubject(assessment.subject)
    setDate(assessment.date)
    setTotalMarks(String(assessment.totalMarks))

    const savedMarks: Record<number, string> = {}
    const savedAbsences: Record<number, boolean> = {}

    assessment.results.forEach(result => {
      if (result.absent) {
        savedAbsences[result.studentId] = true
        savedMarks[result.studentId] = ''
      } else {
        savedMarks[result.studentId] = result.marks
      }
    })

    setMarks(savedMarks)
    setAbsentStudents(savedAbsences)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function deleteAssessment(id: number) {
    if (window.confirm('Are you sure you want to delete this result?')) {
      setAssessments(previous =>
        previous.filter(item => item.id !== id)
      )
    }
  }

  return (
    <div className="exams-page">

      <div className="exams-header">
        <div>
          <h1>Exams & Results</h1>
          <p>Manage class tests and examination results.</p>
        </div>
      </div>

      <div className="assessment-tabs">
        <button
          className={activeType === 'Class Test' ? 'active' : ''}
          onClick={() => {
            setActiveType('Class Test')
            resetForm()
          }}
        >
          Class Test
        </button>

        <button
          className={activeType === 'Exam' ? 'active' : ''}
          onClick={() => {
            setActiveType('Exam')
            resetForm()
          }}
        >
          Exam Results
        </button>
      </div>

      <form className="exam-form" onSubmit={saveAssessment}>

        <div className="exam-form-heading">
          <div>
            <h2>
              {editingId !== null ? 'Edit Saved Results' : activeType === 'Class Test' ? 'Create Class Test' : 'Create Examination'}
            </h2>
            <p>{editingId !== null ? 'Update the saved assessment details and student marks.' : 'Enter assessment details and student marks.'}</p>
          </div>
        </div>

        <div className="exam-form-grid">

          <div className="exam-field">
            <label>{activeType === 'Class Test' ? 'Test Name' : 'Exam Name'}</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={
                activeType === 'Class Test'
                  ? 'e.g. Chapter 1 Test'
                  : 'e.g. Annual Examination'
              }
              required
            />
          </div>

          {activeType === 'Exam' && (
            <div className="exam-field">
              <label>Exam Term</label>
              <select value={term} onChange={e => setTerm(e.target.value)}>
                <option>Mid Term</option>
                <option>Final Term</option>
                <option>Annual Examination</option>
                <option>Mock Examination</option>
                <option>Other</option>
              </select>
            </div>
          )}

          <div className="exam-field">
            <label>Select Class</label>
            <select
              value={className}
              onChange={e => {
                setClassName(e.target.value)
                setMarks({})
                setAbsentStudents({})
              }}
              required
            >
              <option value="">Choose Class</option>
              {classes.map(item => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="exam-field">
            <label>Subject</label>
            <input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="e.g. Mathematics"
              required
            />
          </div>

          <div className="exam-field">
            <label>Assessment Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              required
            />
          </div>

          <div className="exam-field">
            <label>Total Marks</label>
            <input
              type="number"
              min="1"
              value={totalMarks}
              onChange={e => {
                setTotalMarks(e.target.value)
              }}
              required
            />
          </div>

        </div>

        <div className="exam-summary-cards">

          <div className="exam-stat">
            <span>Total Students</span>
            <strong>{classStudents.length}</strong>
          </div>

          <div className="exam-stat">
            <span>Obtained Marks</span>
            <strong>
              {obtainedTotal} / {maxMarks > 0 ? maxMarks * enteredMarks.length : 0}
            </strong>
          </div>

          <div className="exam-stat">
            <span>Class Average</span>
            <strong>{average.toFixed(1)}%</strong>
          </div>

          <div className="exam-stat">
            <span>Pass / Fail</span>
            <strong>{passCount} / {failCount}</strong>
            <small>{absentCount} Absent</small>
          </div>

        </div>

        <div className="exam-marks-heading">
          <div>
            <h2>Student Marks Entry</h2>
            <p>Enter marks or click the red A button to mark a student absent.</p>
          </div>

          <span>Passing: {PASS_PERCENTAGE}%</span>
        </div>

        {!className ? (
          <div className="exam-empty">
            Please select a class to load students.
          </div>
        ) : classStudents.length === 0 ? (
          <div className="exam-empty">
            No students found in this class. Add students first.
          </div>
        ) : (
          <div className="exam-table-container">
            <table className="exam-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Obtained Marks</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {classStudents.map((student, index) => {
                  const isAbsent = !!absentStudents[student.id]
                  const value = marks[student.id] ?? ''

                  const percentage = !isAbsent && value !== '' && maxMarks > 0
                    ? (Number(value) / maxMarks) * 100
                    : null

                  return (
                    <tr key={student.id}>
                      <td>{index + 1}</td>
                      <td>{student.name}</td>
                      <td>{student.roll}</td>

                      <td>
                        <input
                          className="marks-input"
                          type="number"
                          min="0"
                          max={maxMarks}
                          step="any"
                          placeholder={isAbsent ? 'Absent' : 'Enter marks'}
                          value={isAbsent ? '' : value}
                          disabled={isAbsent}
                          onChange={e => updateMark(student.id, e.target.value)}
                        />
                      </td>

                      <td>
                        {percentage === null ? '--' : `${percentage.toFixed(1)}%`}
                      </td>

                      <td>
                        {percentage === null ? '--' : getGrade(percentage)}
                      </td>

                      <td>
                        <div className="exam-status-actions">
                          <button
                            type="button"
                            className={`absent-toggle ${isAbsent ? 'absent-active' : ''}`}
                            title={isAbsent ? 'Mark as present' : 'Mark as absent'}
                            onClick={() => toggleAbsent(student.id)}
                          >
                            A
                          </button>

                          {isAbsent ? (
                            <span className="result-absent">Absent</span>
                          ) : percentage === null ? (
                            <span className="result-pending">Pending</span>
                          ) : percentage >= PASS_PERCENTAGE ? (
                            <span className="result-pass">Pass</span>
                          ) : (
                            <span className="result-fail">Fail</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="exam-form-actions">
          <button type="submit" disabled={!classStudents.length}>
            {editingId !== null ? 'Update Results' : `Save ${activeType} Results`}
          </button>
          {editingId !== null && (
            <button type="button" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

      </form>

     <div className="saved-assessments">
  <div className="saved-assessments-heading">
    <div>
      <h2>Saved Results</h2>
      <p>Previously saved tests and examinations.</p>
    </div>
    <span>{assessments.length} Records</span>
  </div>

  {assessments.length === 0 ? (
    <div className="exam-empty">
      No saved results yet.
    </div>
  ) : (
    <div className="saved-assessments-list">
      {assessments.map(item => (
        <div className="saved-assessment-card" key={item.id}>
          <div>
            <span className="assessment-type">{item.type}</span>
            <h3>{item.title}</h3>
            <p>{item.className} · {item.subject} · {item.date}</p>

            {item.type === 'Exam' && <small>{item.term}</small>}

            <small>
              {item.results.length} Students · Total Marks: {item.totalMarks}
            </small>
          </div>

          <div className="saved-assessment-actions">
            <button type="button" onClick={() => editAssessment(item)}>
              Edit
            </button>

            <button type="button" onClick={() => exportPDF(item)}>
              Export PDF
            </button>

            <button type="button" onClick={() => deleteAssessment(item.id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  )}
</div>
      </div>
    
  )
}

export default Exams