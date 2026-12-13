import { useState } from 'react';
import { LockKeyhole, Eye, EyeOff, ReceiptText } from 'lucide-react';
import logo from '../assets/images/logo.png';

const USERNAME = 'admin';
const PASSWORD = '51109@';

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    if (username.trim() !== USERNAME || password !== PASSWORD) {
      setError('Tên đăng nhập hoặc mật khẩu không chính xác.');
      return;
    }
    setError('');
    onLogin();
  }

  return (
    <main className="login-page">
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          {logo ? <img className="login-logo" src={logo} alt="" /> : <span className="login-brand-icon"><ReceiptText size={24} /></span>}
          <span>PC WORKSPACE</span>
        </div>
        <div className="login-heading-icon"><LockKeyhole size={23} /></div>
        <p className="login-eyebrow">CHÀO MỪNG TRỞ LẠI</p>
        <h1 id="login-title">Đăng nhập</h1>
        <p className="login-subtitle">Đăng nhập để quản lý hóa đơn và bảng giá của bạn.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="username">Tên đăng nhập</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
            value={username}
            onChange={(event) => { setUsername(event.target.value); setError(''); }}
            required
            autoFocus
          />

          <label htmlFor="password">Mật khẩu</label>
          <div className="login-password-wrap">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); }}
              required
            />
            <button className="login-password-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="login-submit" type="submit">Đăng nhập <span aria-hidden="true">→</span></button>
        </form>
        <p className="login-footer">Hệ thống quản lý thanh toán linh kiện PC</p>
      </section>
    </main>
  );
}

export default Login;
