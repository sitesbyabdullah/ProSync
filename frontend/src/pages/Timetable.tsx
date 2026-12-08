
import { useEffect, useState, type FormEvent } from 'react'
import './timetable.css'

type Period = {
  id: number
  teacher: string
  day: string
  period: string
  className: string
  subject: string
}

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const periodNumbers = ['1', '2', '3', '4', '5', '6', '7']

const emptyForm = { className: '', subject: '' }

function getSavedPeriods(): Period[] {
  try {
    const saved = localStorage.getItem('prosync_timetable')
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

function Timetable() {
  const [periods, setPeriods] = useState<Period[]>(getSavedPeriods)
  const [selectedTeacher, setSelectedTeacher] = useState(
    () => localStorage.getItem('prosync_teacher_name') || ''
  )
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [activeCell, setActiveCell] = useState<{
    day: string
    period: string
  } | null>(null)
  const [actionCell, setActionCell] = useState('')
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    localStorage.setItem('prosync_timetable', JSON.stringify(periods))
  }, [periods])

  useEffect(() => {
    const updateName = () => {
      setSelectedTeacher(localStorage.getItem('prosync_teacher_name') || '')
    }

    window.addEventListener('storage', updateName)
    window.addEventListener('prosync-profile-updated', updateName)

    return () => {
      window.removeEventListener('storage', updateName)
      window.removeEventListener('prosync-profile-updated', updateName)
    }
  }, [])

  const teacherPeriods = periods.filter(
    item => item.teacher === selectedTeacher
  )

  function getPeriod(day: string, number: string) {
    return teacherPeriods.find(
      item => item.day === day && item.period === number
    )
  }

  function openCellForm(day: string, number: string) {
    if (!selectedTeacher.trim()) {
      alert('Please set your teacher name in the sidebar first.')
      return
    }

    const item = getPeriod(day, number)

    setActiveCell({ day, period: number })
    setEditingId(item?.id ?? null)
    setForm({
      className: item?.className || '',
      subject: item?.subject || '',
    })
    setActionCell('')
    setShowForm(true)
  }

  function cancelForm() {
    setShowForm(false)
    setActiveCell(null)
    setEditingId(null)
    setForm(emptyForm)
  }

  function savePeriod(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!activeCell) return

    const duplicate = periods.some(item =>
      item.id !== editingId &&
      item.teacher === selectedTeacher &&
      item.day === activeCell.day &&
      item.period === activeCell.period
    )

    if (duplicate) {
      alert('This period is already assigned.')
      return
    }

    if (editingId !== null) {
      setPeriods(previous =>
        previous.map(item =>
          item.id === editingId
            ? {
                ...item,
                className: form.className.trim(),
                subject: form.subject.trim(),
              }
            : item
        )
      )
    } else {
      setPeriods(previous => [
        ...previous,
        {
          id: Date.now(),
          teacher: selectedTeacher,
          day: activeCell.day,
          period: activeCell.period,
          className: form.className.trim(),
          subject: form.subject.trim(),
        },
      ])
    }

    cancelForm()
  }

  function deletePeriod() {
    if (editingId === null) return

    if (window.confirm('Delete this period?')) {
      setPeriods(previous =>
        previous.filter(item => item.id !== editingId)
      )
      cancelForm()
    }
  }

  return (
    <div className="timetable-page">
      <div className="timetable-header">
        <div>
          <h1>Weekly Timetable</h1>
          <p>Monday to Friday · 7 periods daily</p>
        </div>
      </div>

      {showForm && (
        <form className="timetable-form" onSubmit={savePeriod}>
          <h2>{editingId !== null ? 'Edit Period' : 'Add Period'}</h2>

          <input
            placeholder="Class & Section (e.g. 10-A)"
            value={form.className}
            onChange={e =>
              setForm({ ...form, className: e.target.value })
            }
            required
          />

          <input
            placeholder="Subject (e.g. Mathematics)"
            value={form.subject}
            onChange={e =>
              setForm({ ...form, subject: e.target.value })
            }
            required
          />

          <div className="timetable-form-actions">
            <button type="submit">Save</button>
            <button type="button" onClick={cancelForm}>Cancel</button>

            {editingId !== null && (
              <button
                type="button"
                className="timetable-remove-btn"
                onClick={deletePeriod}
              >
                Delete
              </button>
            )}
          </div>
        </form>
      )}

      <div className="timetable-grid-card">
        <div className="timetable-grid-scroll">
          
<table className="weekly-grid">
  <thead>
    <tr>
      <th className="day-heading">DAYS</th>
      {periodNumbers.map(number => (
        <th key={number}>Period {number}</th>
      ))}
    </tr>
  </thead>

  <tbody>
    {days.map(day => (
      <tr key={day}>
        <td className="day-name">{day}</td>

        {periodNumbers.map(number => {
          const item = getPeriod(day, number)
          const cellKey = `${day}-${number}`

          return (
            <td key={number}>
              <div
                className={`timetable-cell ${item ? 'filled-cell' : 'empty-cell'}`}
                onClick={() =>
                  setActionCell(
                    actionCell === cellKey ? '' : cellKey
                  )
                }
              >
                {item ? (
                  <>
                    <strong>{item.className}</strong>
                    <span>{item.subject}</span>
                  </>
                ) : (
                  <span className="empty-cell-text">+</span>
                )}

                {actionCell === cellKey && (
                  <button
                    type="button"
                    className="cell-edit-option"
                    onClick={e => {
                      e.stopPropagation()
                      openCellForm(day, number)
                    }}
                  >
                    {item ? 'Edit' : 'Add'}
                  </button>
                )}
              </div>
            </td>
          )
        })}
      </tr>
    ))}
  </tbody>
</table>

        </div>
      </div>
    </div>
  )
}

export default Timetable
