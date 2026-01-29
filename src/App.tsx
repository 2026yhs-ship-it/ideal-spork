import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './contexts/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Navbar } from './components/Navbar'
import { Home } from './pages/Home'
import { Detail } from './pages/Detail'
import { Write } from './pages/Write'
import { Edit } from './pages/Edit'
import { Login } from './pages/Login'
import { Signup } from './pages/Signup'
import { MyPage } from './pages/MyPage'
import { Search } from './pages/Search'
import './index.css'

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/post/:id" element={<Detail />} />
            <Route path="/search" element={<Search />} />
            <Route path="/write" element={
              <ProtectedRoute>
                <Write />
              </ProtectedRoute>
            } />
            <Route path="/edit/:id" element={
              <ProtectedRoute>
                <Edit />
              </ProtectedRoute>
            } />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/mypage" element={
              <ProtectedRoute>
                <MyPage />
              </ProtectedRoute>
            } />
          </Routes>
        </div>
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </Router>
  )
}

export default App
