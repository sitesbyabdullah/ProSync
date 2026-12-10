
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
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

type Theme = 'default' | 'bright' | 'dark'

function normalizeClassName(value: string | undefined): string {
  const cleaned = (value || '').trim().toUpperCase().replace(/[\s_-]/g, '')
  const romanClasses: Record<string, string> = { IX: '9', X: '10', XI: '11', XII: '12' }
  const match = cleaned.match(/^(IX|XII|XI|X)(.*)$/)
  return match ? `${romanClasses[match[1]]}${match[2]}` : cleaned
}

function readAvailableClasses(): string[] {
  try {
    const savedStudents = localStorage.getItem('prosync_students')
    const students: Student[] = savedStudents ? JSON.parse(savedStudents) : []
    return [...new Set(students.map(student => student.className?.trim()).filter(Boolean) as string[])].sort()
  } catch {
    return []
  }
}

const menuItems = [
  { name: 'Dashboard', icon: '▦' },
  { name: 'Students', icon: '♙' },
  { name: 'Attendance', icon: '✓' },
  { name: 'Timetable', icon: '◷' },
  { name: 'Exams & Results', icon: '✎' },
]

function App() {
  const [isLoggedIn] = useState(
    () =>
      localStorage.getItem('prosync_logged_in') === 'true' ||
      sessionStorage.getItem('prosync_logged_in') === 'true'
  )

  const [activePage, setActivePage] = useState('Dashboard')

  const [totalStudents, setTotalStudents] = useState(0)
  const [presentToday, setPresentToday] = useState(0)
  const [absentToday, setAbsentToday] = useState(0)
  const [hasClassStudents, setHasClassStudents] = useState(false)
  const [leaveToday, setLeaveToday] = useState(0)
  const [markedToday, setMarkedToday] = useState(false)

  const [teacherName, setTeacherName] = useState(
    () => localStorage.getItem('prosync_teacher_name') || ''
  )
  const [setupTeacherName, setSetupTeacherName] = useState('')
  const [teacherClass, setTeacherClass] = useState(
    () => localStorage.getItem('prosync_teacher_class') || ''
  )
  const [teacherClassType, setTeacherClassType] = useState(
    () => localStorage.getItem('prosync_teacher_class_type') || ''
  )
  const [teacherBoard, setTeacherBoard] = useState(
    () => localStorage.getItem('prosync_teacher_board') || ''
  )
  const [teacherShift, setTeacherShift] = useState(
    () => localStorage.getItem('prosync_teacher_shift') || ''
  )
  const [availableClasses, setAvailableClasses] = useState<string[]>(readAvailableClasses)

  const [profileImage, setProfileImage] = useState(
    () => localStorage.getItem('prosync_teacher_photo') || ''
  )

  const [editingProfile, setEditingProfile] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('prosync_theme')
    if (savedTheme === 'bright' || savedTheme === 'dark') return savedTheme
    return 'default'
  })

  const [themeMenuOpen, setThemeMenuOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('prosync_theme', theme)
  }, [theme])

  useEffect(() => {
    if (activePage !== 'Dashboard') return

    try {
      const savedStudents = localStorage.getItem('prosync_students')
      const students: Student[] = savedStudents
        ? JSON.parse(savedStudents)
        : []

      const visibleStudents = teacherClass
        ? students.filter(
            student => normalizeClassName(student.className) === normalizeClassName(teacherClass)
          )
        : students

      const classExists = visibleStudents.length > 0
      setHasClassStudents(classExists)
      setTotalStudents(visibleStudents.length)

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

      visibleStudents.forEach(student => {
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
      setHasClassStudents(false)
      setTotalStudents(0)
      setPresentToday(0)
      setAbsentToday(0)
      setLeaveToday(0)
      setMarkedToday(false)
    }
  }, [activePage, isLoggedIn, teacherClass])

  function saveTeacherName() {
    const name = teacherName.trim()

    if (!name) {
      alert('Please enter your name.')
      return
    }

    setTeacherName(name)
    localStorage.setItem('prosync_teacher_name', name)

    const selectedClass = teacherClass.trim()
    const selectedClassType = teacherClassType.trim()
    const selectedBoard = teacherBoard.trim()
    const selectedShift = teacherShift.trim()

    setTeacherClass(selectedClass)
    setTeacherClassType(selectedClassType)
    setTeacherBoard(selectedBoard)
    setTeacherShift(selectedShift)

    const profileFields: Record<string, string> = {
      prosync_teacher_class: selectedClass,
      prosync_teacher_class_type: selectedClassType,
      prosync_teacher_board: selectedBoard,
      prosync_teacher_shift: selectedShift,
    }

    Object.entries(profileFields).forEach(([key, value]) => {
      if (value) localStorage.setItem(key, value)
      else localStorage.removeItem(key)
    })

    setAvailableClasses(readAvailableClasses())
    setEditingProfile(false)
    window.dispatchEvent(new Event('prosync-profile-updated'))
  }

  function completeInitialSetup() {
    const name = setupTeacherName.trim()
    if (!name) {
      alert('Please enter your name to continue.')
      return
    }

    localStorage.setItem('prosync_teacher_name', name)
    setTeacherName(name)
    window.dispatchEvent(new Event('prosync-profile-updated'))
  }

  function uploadProfilePicture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Please choose an image smaller than 2 MB.')
      event.target.value = ''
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

  function openProfileMenu() {
    setAvailableClasses(readAvailableClasses())
    setProfileMenuOpen(previous => !previous)
    setEditingProfile(false)
    setThemeMenuOpen(false)
  }

  function selectPage(page: string) {
    setActivePage(page)
    setProfileMenuOpen(false)
    setEditingProfile(false)
    setThemeMenuOpen(false)
  }

  function selectTheme(selectedTheme: Theme) {
    setTheme(selectedTheme)
    setThemeMenuOpen(false)
  }

  const profileAvatar = profileImage ? (
    <img src={profileImage} alt="Teacher profile" />
  ) : (
    <span>{teacherName.charAt(0).toUpperCase()}</span>
  )

  if (!teacherName.trim()) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          background: '#081426',
          color: '#ffffff',
          fontFamily: 'inherit',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '430px',
            padding: '32px',
            borderRadius: '20px',
            background: '#10213a',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 24px 70px rgba(0,0,0,0.28)',
          }}
        >
          <h1 style={{ margin: '0 0 8px', fontSize: '30px', letterSpacing: '-1px' }}>
            Pro<span style={{ color: '#55a6ff' }}>Sync</span>
          </h1>
          <p style={{ margin: '0 0 28px', color: '#b8c5d8', lineHeight: 1.6 }}>
            Welcome! Please enter your name to set up your teacher account.
          </p>
          <label
            htmlFor="initial-teacher-name"
            style={{ display: 'block', marginBottom: '9px', fontSize: '13px', fontWeight: 700 }}
          >
            Teacher name <span style={{ color: '#ff8585' }}>*</span>
          </label>
          <input
            id="initial-teacher-name"
            autoFocus
            value={setupTeacherName}
            onChange={event => setSetupTeacherName(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter') completeInitialSetup()
            }}
            placeholder="Enter your name"
            style={{
              width: '100%',
              minHeight: '48px',
              boxSizing: 'border-box',
              padding: '0 14px',
              borderRadius: '10px',
              border: '1px solid #344b69',
              outline: 'none',
              background: '#0a192d',
              color: '#ffffff',
              fontSize: '15px',
              marginBottom: '16px',
            }}
          />
          <button
            type="button"
            onClick={completeInitialSetup}
            style={{
              width: '100%',
              minHeight: '48px',
              border: 0,
              borderRadius: '10px',
              background: '#2677df',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Continue to ProSync
          </button>
          <p style={{ margin: '16px 0 0', color: '#8799b2', fontSize: '12px', textAlign: 'center' }}>
            Your name will be saved on this device.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">
          Pro<span>Sync</span>
        </h2>

        <p className="menu-title">MAIN MENU</p>

        <nav className="desktop-nav">
          {menuItems.map(item => (
            <button
              type="button"
              key={item.name}
              className={activePage === item.name ? 'active' : ''}
              onClick={() => selectPage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="profile">
          <button
            type="button"
            className="profile-avatar-button"
            title="Open profile menu"
            onClick={openProfileMenu}
          >
            {profileAvatar}
          </button>

          <div className="profile-details">
            <strong>{teacherName}</strong>
            <small>Teacher Account</small>
          </div>

          <button
            type="button"
            className="profile-more-btn"
            title="Profile options"
            onClick={openProfileMenu}
          >
            ⋮
          </button>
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

              <div className="theme-switcher">
                <button
                  type="button"
                  className="notification theme-toggle"
                  title="Change Theme"
                  aria-expanded={themeMenuOpen}
                  onClick={() => setThemeMenuOpen(previous => !previous)}
                >
                  <span className="theme-toggle-icon">
                    {theme === 'bright' ? '☀' : theme === 'dark' ? '☾' : '◐'}
                  </span>
                  <span>Theme</span>
                  <span className="theme-chevron">⌄</span>
                </button>

                {themeMenuOpen && (
                  <>
                    <button
                      type="button"
                      className="theme-backdrop"
                      aria-label="Close theme menu"
                      onClick={() => setThemeMenuOpen(false)}
                    />

                    <div className="theme-dropdown">
                      <p className="theme-dropdown-title">CHOOSE THEME</p>

                      <button
                        type="button"
                        className={theme === 'default' ? 'selected' : ''}
                        onClick={() => selectTheme('default')}
                      >
                        <span className="theme-option-icon navy-icon">◐</span>
                        <span className="theme-option-text">
                          <strong>Default</strong>
                          <small>Navy blue</small>
                        </span>
                        {theme === 'default' && <span className="theme-check">✓</span>}
                      </button>

                      <button
                        type="button"
                        className={theme === 'bright' ? 'selected' : ''}
                        onClick={() => selectTheme('bright')}
                      >
                        <span className="theme-option-icon bright-icon">☀</span>
                        <span className="theme-option-text">
                          <strong>Bright</strong>
                          <small>Clean white</small>
                        </span>
                        {theme === 'bright' && <span className="theme-check">✓</span>}
                      </button>

                      <button
                        type="button"
                        className={theme === 'dark' ? 'selected' : ''}
                        onClick={() => selectTheme('dark')}
                      >
                        <span className="theme-option-icon dark-icon">☾</span>
                        <span className="theme-option-text">
                          <strong>Dark</strong>
                          <small>Midnight black</small>
                        </span>
                        {theme === 'dark' && <span className="theme-check">✓</span>}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </header>

            <section className="stats">
              <div className="card">
                <span>Total Students</span>
                <h2>{hasClassStudents ? totalStudents : 'NoClass'}</h2>
                <small>Registered students</small>
              </div>

              <div className="card">
                <span>Present Today</span>
                <h2>{hasClassStudents ? presentToday : 'NoClass'}</h2>
                <small>Students present</small>
              </div>

              <div className="card">
                <span>Absent Today</span>
                <h2>{hasClassStudents ? absentToday : 'NoClass'}</h2>
                <small>Students absent</small>
              </div>

              <div className="card">
                <span>Class Details</span>
                <h2>{teacherClass || 'Whole School'}</h2>
                <small>
                  {[teacherClassType, teacherBoard, teacherShift].filter(Boolean).join(' · ') ||
                    'Set your class details in Profile'}
                </small>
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

      {/* MOBILE BOTTOM NAVIGATION */}

      <nav className="bottom-nav">
        {menuItems.map(item => (
          <button
            type="button"
            key={item.name}
            className={`bottom-nav-item ${activePage === item.name ? 'active' : ''}`}
            onClick={() => selectPage(item.name)}
          >
            <span className="bottom-nav-icon">{item.icon}</span>
            <span className="bottom-nav-label">
              {item.name === 'Exams & Results' ? 'Results' : item.name}
            </span>
          </button>
        ))}

        <button
          type="button"
          className={`bottom-nav-item profile-nav-item ${profileMenuOpen ? 'active' : ''}`}
          onClick={openProfileMenu}
        >
          <span className="bottom-nav-avatar">{profileAvatar}</span>
          <span className="bottom-nav-label">Profile</span>
        </button>
      </nav>

      {/* PROFILE DROP-UP MENU */}

      {profileMenuOpen && (
        <>
          <button
            type="button"
            className="profile-menu-backdrop"
            aria-label="Close profile menu"
            onClick={() => {
              setProfileMenuOpen(false)
              setEditingProfile(false)
            }}
          />

          <div className="profile-dropdown">
            <div className="profile-dropdown-header">
              <div className="profile-dropdown-avatar">{profileAvatar}</div>

              <div className="profile-dropdown-info">
                <strong>{teacherName}</strong>
                <span>Teacher Account</span>
                {teacherClass && <small>{teacherClass} · {[teacherClassType, teacherBoard, teacherShift].filter(Boolean).join(" · ")}</small>}
              </div>

              <button
                type="button"
                className="profile-close-btn"
                onClick={() => {
                  setProfileMenuOpen(false)
                  setEditingProfile(false)
                }}
                aria-label="Close profile menu"
              >
                ×
              </button>
            </div>

            <div className="profile-dropdown-divider" />

            {editingProfile ? (
              <div className="profile-edit">
                <label htmlFor="teacher-name-input">Teacher name</label>
                <input
                  id="teacher-name-input"
                  value={teacherName}
                  onChange={e => setTeacherName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') saveTeacherName()
                  }}
                  autoFocus
                  placeholder="Your name"
                />

                <label htmlFor="teacher-class-select" style={{ display: 'block', marginTop: '16px' }}>
                  Your Class <span style={{ fontWeight: 400, opacity: 0.7 }}>(optional)</span>
                </label>
                <select
                  id="teacher-class-select"
                  value={teacherClass}
                  onChange={e => setTeacherClass(e.target.value)}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    marginTop: '7px',
                    padding: '0 12px',
                    borderRadius: '9px',
                    border: '1px solid var(--card-border, #d5dbe5)',
                    background: 'var(--card-bg, #ffffff)',
                    color: 'var(--text-main, #172033)',
                    font: 'inherit',
                  }}
                >
                  <option value="">All Classes (Whole School)</option>
                  {teacherClass && !availableClasses.includes(teacherClass) && (
                    <option value={teacherClass}>{teacherClass}</option>
                  )}
                  {availableClasses.map(className => (
                    <option key={className} value={className}>{className}</option>
                  ))}
                </select>

                <label htmlFor="teacher-class-type-select" style={{ display: 'block', marginTop: '16px' }}>
                  Class Type
                </label>
                <select
                  id="teacher-class-type-select"
                  value={teacherClassType}
                  onChange={e => setTeacherClassType(e.target.value)}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    marginTop: '7px',
                    padding: '0 12px',
                    borderRadius: '9px',
                    border: '1px solid var(--card-border, #d5dbe5)',
                    background: 'var(--card-bg, #ffffff)',
                    color: 'var(--text-main, #172033)',
                    font: 'inherit',
                  }}
                >
                  <option value="">Select Class Type</option>
                  <option value="Boys">Boys</option>
                  <option value="Girls">Girls</option>
                </select>

                <label htmlFor="teacher-board-select" style={{ display: 'block', marginTop: '16px' }}>
                  Board
                </label>
                <select
                  id="teacher-board-select"
                  value={teacherBoard}
                  onChange={e => setTeacherBoard(e.target.value)}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    marginTop: '7px',
                    padding: '0 12px',
                    borderRadius: '9px',
                    border: '1px solid var(--card-border, #d5dbe5)',
                    background: 'var(--card-bg, #ffffff)',
                    color: 'var(--text-main, #172033)',
                    font: 'inherit',
                  }}
                >
                  <option value="">Select Board</option>
                  <option value="Sindh Board">Sindh Board</option>
                  <option value="Federal Board">Federal Board</option>
                  <option value="Cambridge">Cambridge</option>
                  <option value="Other">Other</option>
                </select>

                <label htmlFor="teacher-shift-select" style={{ display: 'block', marginTop: '16px' }}>
                  Shift
                </label>
                <select
                  id="teacher-shift-select"
                  value={teacherShift}
                  onChange={e => setTeacherShift(e.target.value)}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    marginTop: '7px',
                    padding: '0 12px',
                    borderRadius: '9px',
                    border: '1px solid var(--card-border, #d5dbe5)',
                    background: 'var(--card-bg, #ffffff)',
                    color: 'var(--text-main, #172033)',
                    font: 'inherit',
                  }}
                >
                  <option value="">Select Shift</option>
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                </select>

                <div className="profile-edit-actions">
                  <button
                    type="button"
                    className="profile-cancel-btn"
                    onClick={() => {
                      setTeacherName(
                        localStorage.getItem('prosync_teacher_name') || ''
                      )
                      setTeacherClass(localStorage.getItem('prosync_teacher_class') || '')
                      setTeacherClassType(localStorage.getItem('prosync_teacher_class_type') || '')
                      setTeacherBoard(localStorage.getItem('prosync_teacher_board') || '')
                      setTeacherShift(localStorage.getItem('prosync_teacher_shift') || '')
                      setEditingProfile(false)
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="profile-save-btn"
                    onClick={saveTeacherName}
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="profile-menu-action"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>▧</span>
                  <span>Change Profile Picture</span>
                </button>

                <button
                  type="button"
                  className="profile-menu-action"
                  onClick={() => setEditingProfile(true)}
                >
                  <span>✎</span>
                  <span>Edit Teacher Profile</span>
                </button>

                <button
                  type="button"
                  className="profile-menu-action"
                  onClick={() => selectPage('Dashboard')}
                >
                  <span>♙</span>
                  <span>Teacher Account</span>
                </button>

                <div className="profile-dropdown-divider" />

                <button
                  type="button"
                  className="profile-action"
                  onClick={() => {
                    window.open(
                      'https://wa.me/923006234728?text=Hello!%20I%20want%20to%20share%20feedback%20about%20ProSync.',
                      '_blank'
                    )
                    setProfileMenuOpen(false)
                  }}
                >
                  💬 Feedback
                </button>
              </>
            )}
          </div>
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={uploadProfilePicture}
      />
    </div>
  )
}

export default App
