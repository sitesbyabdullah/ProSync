
import { useEffect, useState, type FormEvent } from 'react'
import './Students.css'

type Student = {
  id: number
  name: string
  roll: string
  gr: string
  className: string
  father: string
  contact: string
}

const emptyForm = {
  name: '',
  roll: '',
  gr: '',
  className: '',
  father: '',
  contact: '',
}

function Students() {
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('prosync_students')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [selectedClass, setSelectedClass] = useState('All Classes')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  useEffect(() => {
    localStorage.setItem('prosync_students', JSON.stringify(students))
  }, [students])

  const classOptions = Array.from(
    new Set(
      students
        .map(student => student.className.trim())
        .filter(Boolean)
    )
  ).sort((a, b) =>
    a.localeCompare(b, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  )

  const sortedStudents = [...students].sort((a, b) =>
    a.roll.localeCompare(b.roll, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  )

  const filteredStudents = sortedStudents.filter(student => {
    const matchesClass =
      selectedClass === 'All Classes' ||
      student.className.trim() === selectedClass

    const matchesSearch = [
      student.name,
      student.roll,
      student.gr,
      student.className,
      student.father,
      student.contact,
    ].some(value =>
      value.toLowerCase().includes(search.toLowerCase())
    )

    return matchesClass && matchesSearch
  })

  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function editStudent(student: Student) {
    setEditingId(student.id)
    setForm({
      name: student.name,
      roll: student.roll,
      gr: student.gr,
      className: student.className,
      father: student.father,
      contact: student.contact,
    })
    setShowForm(true)
  }

  function saveStudent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const newStudent = {
      ...form,
      name: form.name.trim(),
      roll: form.roll.trim(),
      gr: form.gr.trim(),
      className: form.className.trim(),
      father: form.father.trim(),
      contact: form.contact.trim(),
    }

    if (editingId !== null) {
      setStudents(previous =>
        previous.map(student =>
          student.id === editingId
            ? { ...student, ...newStudent }
            : student
        )
      )
    } else {
      setStudents(previous => [
        ...previous,
        {
          id: Date.now(),
          ...newStudent,
        },
      ])
    }

    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  function deleteStudent(id: number) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this student?'
    )

    if (confirmed) {
      setStudents(previous =>
        previous.filter(student => student.id !== id)
      )
    }
  }

  function cancelForm() {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  return (
    <div className="students-page">
      <div className="students-header">
        <div>
          <h1>Students</h1>
          <p>Manage student records and personal information.</p>
        </div>

        <button onClick={openAddForm}>+ Add Student</button>
      </div>

      <div className="students-toolbar">
        <select
          value={selectedClass}
          onChange={e => setSelectedClass(e.target.value)}
          aria-label="Select class"
        >
          <option value="All Classes">All Classes</option>
          {classOptions.map(className => (
            <option key={className} value={className}>
              {className}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search by name, roll number, GR or class..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="students-total">
          Total Students: <strong>{filteredStudents.length}</strong>
        </div>
      </div>

      {showForm && (
        <form className="student-form" onSubmit={saveStudent}>
          <h2>
            {editingId !== null ? 'Edit Student Details' : 'Add New Student'}
          </h2>

          <div className="student-field">
            <label>Student Name</label>
            <input
              placeholder="Enter student name"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="student-field">
            <label>Roll Number</label>
            <input
              placeholder="Enter roll number"
              value={form.roll}
              onChange={e => setForm({ ...form, roll: e.target.value })}
              required
            />
          </div>

          <div className="student-field">
            <label>GR Number</label>
            <input
              placeholder="Enter GR number"
              value={form.gr}
              onChange={e => setForm({ ...form, gr: e.target.value })}
              required
            />
          </div>

          <div className="student-field">
            <label>Class & Section</label>
            <input
              placeholder="e.g. 10-A"
              value={form.className}
              onChange={e => setForm({ ...form, className: e.target.value })}
              required
            />
          </div>

          <div className="student-field">
            <label>Father's Name</label>
            <input
              placeholder="Enter father's name"
              value={form.father}
              onChange={e => setForm({ ...form, father: e.target.value })}
              required
            />
          </div>

          <div className="student-field">
            <label>Contact Number</label>
            <input
              type="tel"
              placeholder="Enter contact number"
              value={form.contact}
              onChange={e => setForm({ ...form, contact: e.target.value })}
              required
            />
          </div>

          <div className="student-form-actions">
            <button type="submit">
              {editingId !== null ? 'Update Student' : 'Save Student'}
            </button>

            <button type="button" onClick={cancelForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Roll No.</th>
              <th>Student Name</th>
              <th>GR No.</th>
              <th>Class</th>
              <th>Father's Name</th>
              <th>Contact</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.length > 0 ? (
              filteredStudents.map(student => (
                <tr key={student.id}>
                  <td>{student.roll}</td>
                  <td>{student.name}</td>
                  <td>{student.gr}</td>
                  <td>{student.className}</td>
                  <td>{student.father}</td>
                  <td>{student.contact}</td>
                  <td>
                    <div className="student-actions">
                      <button
                        type="button"
                        onClick={() => editStudent(student)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteStudent(student.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="students-empty">
                  {search
                    ? 'No matching students found.'
                    : selectedClass !== 'All Classes'
                      ? 'No students found in this class.'
                      : 'No students added yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Students
