import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { User, Mail, Phone, MapPin, Save, Camera, Eye, EyeOff, Lock } from 'lucide-react'
import { useNotification } from '../context/NotificationContext'
import './Profile.css'

const Profile = () => {
  const { user, updateProfile, verifyPassword } = useAuth()
  const { showNotification } = useNotification()
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    avatar: user?.avatar || ''
  })
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOldPassword, setShowOldPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const fileInputRef = useRef(null)

  const navigate = useNavigate()
  const isInitialMount = useRef(true)

  useEffect(() => {
    if (!user) {
      if (isInitialMount.current) {
        showNotification({
          type: 'confirm',
          title: 'Yêu cầu đăng nhập',
          message: 'Vui lòng đăng nhập để tiếp tục mua hàng.',
          onConfirm: () => navigate('/login')
        })
      }
      navigate('/login')
    } else {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        avatar: user.avatar || ''
      })
    }
    isInitialMount.current = false
  }, [user, navigate, showNotification])

  if (!user) return null

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        showNotification({ type: 'error', message: 'Kích thước ảnh quá lớn. Vui lòng chọn ảnh dưới 2MB.' })
        return
      }
      
      const reader = new FileReader()
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, avatar: reader.result }))
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (newPassword || oldPassword || confirmPassword) {
      if (!oldPassword) {
        showNotification({ type: 'error', message: 'Vui lòng nhập mật khẩu cũ để đổi mật khẩu.' })
        return
      }
      if (!verifyPassword(oldPassword)) {
        showNotification({ type: 'error', message: 'Mật khẩu cũ không chính xác!' })
        return
      }
      if (newPassword.length < 6) {
        showNotification({ type: 'error', message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' })
        return
      }
      if (newPassword !== confirmPassword) {
        showNotification({ type: 'error', message: 'Mật khẩu mới nhập lại không khớp!' })
        return
      }
    }
    try {
      updateProfile({
        ...formData,
        ...(newPassword ? { password: newPassword } : {})
      })
      showNotification({ type: 'success', message: 'Đã cập nhật hồ sơ thành công!' })
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      showNotification({ type: 'error', message: 'Có lỗi xảy ra khi cập nhật!' })
      console.error(error)
    }
  }

  const roleText =
    user.role === 'Manager'
      ? 'Quản Lý Cửa Hàng'
      : user.role === 'Staff'
        ? 'Nhân Viên Cửa Hàng'
        : 'Khách Hàng Thành Viên'

  return (
    <div className="container mx-auto px-4 py-8 flex justify-center">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 sm:p-8 w-full max-w-2xl border border-gray-100 dark:border-gray-700">
        <h2 className="text-2xl font-bold mb-6 text-primary border-b border-gray-100 dark:border-gray-700 pb-4">Hồ Sơ Của Tôi</h2>
        
        <div className="flex gap-6 items-center mb-8 pb-6 border-b border-gray-100 dark:border-gray-700">
          <div 
            className="relative group cursor-pointer shrink-0" 
            onClick={() => fileInputRef.current?.click()}
            title="Nhấp để thay đổi ảnh đại diện"
          >
            <div className="w-24 h-24 bg-primary text-white flex justify-center items-center overflow-hidden rounded-full text-4xl font-bold shadow-md border-4 border-white dark:border-gray-800">
              {formData.avatar ? (
                <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                formData.name?.charAt(0).toUpperCase() || 'U'
              )}
            </div>
            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="text-white" size={28} />
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
              accept="image/png, image/jpeg, image/jpg" 
              className="hidden" 
            />
          </div>
          <div>
            <h3 className="font-bold text-xl md:text-2xl text-gray-900 dark:text-white">{formData.name}</h3>
            <p className="text-gray-500 mt-1">{roleText}</p>
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-sm text-primary hover:underline mt-2 inline-block font-medium cursor-pointer"
            >
              Thay đổi ảnh đại diện
            </button>
          </div>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium sm:w-40 shrink-0">
              <User size={18} className="text-gray-400" /> Họ và tên
            </label>
            <input 
              type="text" 
              name="name" 
              value={formData.name} 
              onChange={handleChange} 
              className="flex-1 w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg py-2.5 px-4 outline-none focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-600 transition-all" 
              required
            />
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium sm:w-40 shrink-0">
              <Mail size={18} className="text-gray-400" /> Email
            </label>
            <input 
              type="email" 
              name="email" 
              value={formData.email} 
              onChange={handleChange} 
              className="flex-1 w-full bg-gray-100 dark:bg-gray-600 text-gray-500 dark:text-gray-400 rounded-lg py-2.5 px-4 outline-none border border-gray-200 dark:border-gray-600 cursor-not-allowed" 
              readOnly
              title="Không thể thay đổi email"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label className="flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium sm:w-40 shrink-0">
              <Phone size={18} className="text-gray-400" /> Số điện thoại
            </label>
            <input 
              type="tel" 
              name="phone" 
              value={formData.phone} 
              onChange={handleChange} 
              className="flex-1 w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg py-2.5 px-4 outline-none focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-600 transition-all" 
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
            <label className="flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium sm:w-40 shrink-0 mt-2.5">
              <MapPin size={18} className="text-gray-400" /> Địa chỉ
            </label>
            <textarea 
              name="address" 
              value={formData.address} 
              onChange={handleChange} 
              className="flex-1 w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg py-2.5 px-4 outline-none focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-600 transition-all resize-none" 
              rows={3}
            />
          </div>

          {/* Optional password change */}
          <div className="pt-5 mt-2 border-t border-gray-100 dark:border-gray-700 space-y-4">
            <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Lock size={16} className="text-primary" /> Đổi mật khẩu (Nếu muốn)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Mật khẩu cũ</label>
                <div className="relative">
                  <input
                    type={showOldPassword ? 'text' : 'password'}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg py-2 pl-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-600"
                  />
                  {oldPassword.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowOldPassword(!showOldPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showOldPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Mật khẩu mới</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg py-2 pl-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-600"
                  />
                  {newPassword.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Nhập lại mật khẩu</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg py-2 pl-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-primary border border-gray-200 dark:border-gray-600"
                  />
                  {confirmPassword.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end mt-4 pt-6 border-t border-gray-100 dark:border-gray-700">
            <button type="submit" className="bg-primary hover:bg-primary-dark text-white px-8 py-3 rounded-xl flex items-center gap-2 font-medium transition-colors shadow-sm cursor-pointer">
              <Save size={20} /> Lưu hồ sơ
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Profile
