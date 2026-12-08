
import { useEffect, useRef, useState } from 'react'
import './App.css'
import Students from './pages/Students.tsx'
import Attendance from './pages/Attendance'
import Timetable from './pages/Timetable.tsx'
import Exams from './pages/Exams.tsx'

type Student = {
  id: number
  className: string
}

type AttendanceStatus = 'Present' | 'Absent' | 'Leave'

type DailyAttendance = {
  [studentId: string]: AttendanceStatus
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    () =>
      localStorage.getItem('prosync_logged_in') === 'true' ||
      sessionStorage.getItem('prosync_logged_in') === 'true'
  )

  const [activePage, setActivePage] = useState('Dashboard')

  const [totalStudents, setTotalStudents] = useState(0)
  const [presentToday, setPresentToday] = useState(0)
  const [absentToday, setAbsentToday] = useState(0)
  const [assignedClasses, setAssignedClasses] = useState(0)
  const [leaveToday, setLeaveToday] = useState(0)
  const [markedToday, setMarkedToday] = useState(false)

  const [teacherName, setTeacherName] = useState(
    () => localStorage.getItem('prosync_teacher_name') || 'Teacher'
  )

  const [profileImage, setProfileImage] = useState(
    () => localStorage.getItem('prosync_teacher_photo') || ''
  )

  const [editingProfile, setEditingProfile] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isLoggedIn || activePage !== 'Dashboard') return

    try {
      const savedStudents = localStorage.getItem('prosync_students')
      const students: Student[] = savedStudents
        ? JSON.parse(savedStudents)
        : []

      const classes = new Set(
        students.map(student => student.className).filter(Boolean)
      )

      setTotalStudents(students.length)
      setAssignedClasses(classes.size)

      const now = new Date()
      const today =
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

      const savedAttendance = localStorage.getItem('prosync_attendance')
      const allAttendance = savedAttendance
        ? JSON.parse(savedAttendance)
        : {}

      const todayRecords: DailyAttendance = allAttendance[today] || {}

      let present = 0
      let absent = 0
      let leave = 0

      students.forEach(student => {
        const status = todayRecords[String(student.id)]

        if (status === 'Present') present++
        if (status === 'Absent') absent++
        if (status === 'Leave') leave++
      })

      setPresentToday(present)
      setAbsentToday(absent)
      setLeaveToday(leave)
      setMarkedToday(present + absent + leave > 0)
    } catch {
      setTotalStudents(0)
      setPresentToday(0)
      setAbsentToday(0)
      setAssignedClasses(0)
      setLeaveToday(0)
      setMarkedToday(false)
    }
  }, [activePage, isLoggedIn])




  function handleLogout() {
    localStorage.removeItem('prosync_logged_in')
    sessionStorage.removeItem('prosync_logged_in')
    setIsLoggedIn(false)
    setActivePage('Dashboard')
    setEditingProfile(false)
  }

  function saveTeacherName() {
    const name = teacherName.trim()

    if (!name) {
      alert('Please enter your name.')
      return
    }

    setTeacherName(name)
    localStorage.setItem('prosync_teacher_name', name)
    setEditingProfile(false)

    window.dispatchEvent(new Event('prosync-profile-updated'))
  }

  function uploadProfilePicture(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Please choose an image smaller than 2 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileImage(reader.result)
        localStorage.setItem('prosync_teacher_photo', reader.result)
      }
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  
  const menuItems = [
    'Dashboard',
    'Students',
    'Attendance',
    'Timetable',
    'Exams & Results',
  ]

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">
          Pro<span>Sync</span>
        </h2>

        <p className="menu-title">MAIN MENU</p>

        <nav>
          {menuItems.map(item => (
            <a
              key={item}
              className={activePage === item ? 'active' : ''}
              onClick={() => setActivePage(item)}
            >
              {item === 'Dashboard' && '▦ '}
              {item === 'Students' && '♙ '}
              {item === 'Attendance' && '✓ '}
              {item === 'Timetable' && '◷ '}
              {item === 'Exams & Results' && '✎ '}
              {item}
            </a>
          ))}
        </nav>

        <div className="profile">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={uploadProfilePicture}
          />

          <button
            type="button"
            className="profile-avatar-button"
            title="Change profile picture"
            onClick={() => fileInputRef.current?.click()}
          >
            {profileImage ? (
              <img src={profileImage} alt="Teacher profile" />
            ) : (
              <span>{teacherName.charAt(0).toUpperCase()}</span>
            )}
            <small className="avatar-camera">+</small>
          </button>

          <div className="profile-details">
            {editingProfile ? (
              <div className="profile-edit">
                <input
                  value={teacherName}
                  onChange={e => setTeacherName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') saveTeacherName()
                  }}
                  autoFocus
                  placeholder="Your name"
                />

                <button type="button" onClick={saveTeacherName}>
                  Save
                </button>
              </div>
            ) : (
              <>
                <strong>{teacherName}</strong>
                <small>Teacher Account</small>

                <button
                  type="button"
                  className="edit-profile-btn"
                  onClick={() => setEditingProfile(true)}
                >
                  Edit Profile
                </button>

                <button
                  type="button"
                  className="logout-btn"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      <main className="main">
        {activePage === 'Dashboard' && (
          <>
            <header>
              <div>
                <h1>Dashboard</h1>
                <p>
                  Welcome back, {teacherName}! Here's your academic overview.
                </p>
              </div>

              <button className="notification" title="Notifications">
                ♧
              </button>
            </header>

            <section className="stats">
              <div className="card">
                <span>Total Students</span>
                <h2>{totalStudents}</h2>
                <small>Registered students</small>
              </div>

              <div className="card">
                <span>Present Today</span>
                <h2>{presentToday}</h2>
                <small>Students present</small>
              </div>

              <div className="card">
                <span>Absent Today</span>
                <h2>{absentToday}</h2>
                <small>Students absent</small>
              </div>

              <div className="card">
                <span>Assigned Classes</span>
                <h2>{assignedClasses}</h2>
                <small>Registered classes</small>
              </div>
            </section>

            <section className="welcome-card">
              <h2>Welcome to ProSync 👋</h2>
              <p>
                Your academic management workspace.
                Manage students, attendance, timetable, exams
                and results from one place.
              </p>
            </section>

            <section className="bottom-section">
              <div className="card">
                <h3>Today's Attendance</h3>

                {markedToday ? (
                  <>
                    <p>Present: {presentToday}</p>
                    <p>Absent: {absentToday}</p>
                    <p>On Leave: {leaveToday}</p>
                    <p>
                      Total Marked: {presentToday + absentToday + leaveToday}
                    </p>
                  </>
                ) : (
                  <p>Today's attendance has not been marked yet.</p>
                )}
              </div>

              <div className="card">
                <h3>Upcoming Tasks</h3>
                <p>No upcoming tasks yet.</p>
              </div>
            </section>
          </>
        )}

        {activePage === 'Students' && <Students />}
        {activePage === 'Attendance' && <Attendance />}
        {activePage === 'Timetable' && <Timetable />}
        {activePage === 'Exams & Results' && <Exams />}
      </main>
    </div>
  )
}

export default App
