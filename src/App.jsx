import {Routes, Route,Navigate, useNavigate} from 'react-router-dom';
import { Fragment, useState } from 'react';
import { publicRoutes } from './routes';
import DefaultLayout from './layouts/DefaultLayout';
import { ToastContainer } from 'react-toastify';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loadModels, loadInvoices, loadPriceLists, priceListToTables } from './services/api.js';
import { setModels } from './redux/actions/modelActions.js';
import 'react-toastify/dist/ReactToastify.css';
import 'sweetalert2/dist/sweetalert2.min.css'
import Login from './pages/Login.jsx';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function hasValidSession() {
  const expiresAt = Number(sessionStorage.getItem('invoice-auth-expires-at'));
  const valid = sessionStorage.getItem('invoice-auth') === 'admin' && Number.isFinite(expiresAt) && expiresAt > Date.now();
  if (!valid) {
    sessionStorage.removeItem('invoice-auth');
    sessionStorage.removeItem('invoice-auth-expires-at');
  }
  return valid;
}

function App() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { theme } = useSelector((state) => state.theme);
  const [authenticated, setAuthenticated] = useState(hasValidSession);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  useEffect(() => {
    if (!authenticated) return undefined;
    const expiresAt = Number(sessionStorage.getItem('invoice-auth-expires-at'));
    const timeout = window.setTimeout(() => {
      sessionStorage.removeItem('invoice-auth');
      sessionStorage.removeItem('invoice-auth-expires-at');
      setAuthenticated(false);
    }, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) return undefined;
    let active = true;
    Promise.all([loadModels(), loadInvoices('customer'), loadInvoices('freelancer'), loadPriceLists()])
      .then(([models, customers, freelancers, priceLists]) => {
        if (!active) return;
        const tables = priceListToTables(priceLists);
        dispatch(setModels(models));
        dispatch({ type: 'SET_CLIENT_PRICES', payload: tables.client });
        dispatch({ type: 'SET_FREELANCER_PRICES', payload: tables.freelancer });
        dispatch({ type: 'SET_INVOICES', payload: [...customers, ...freelancers] });
      })
      .catch((error) => console.error('Không thể tải dữ liệu từ backend:', error));
    return () => { active = false; };
  }, [dispatch, authenticated]);

  if (!authenticated) {
    return <Login onLogin={() => {
      sessionStorage.setItem('invoice-auth', 'admin');
      sessionStorage.setItem('invoice-auth-expires-at', String(Date.now() + SESSION_DURATION_MS));
      setAuthenticated(true);
      navigate('/client-invoices', { replace: true });
    }} />;
  }

  return (
    <>
    <Routes>
      <Route path="/" element={<Navigate to="/client-invoices" replace />} />
      {
        publicRoutes.map((route, index) => {
          const Page = route.component;
          let Layout = DefaultLayout;
          if(route.layout) {
            Layout = route.layout;
          } else if(route.layout === null) {
            Layout = Fragment;
          }
          return (
            <Route
              key={index}
              path={route.path}
              element={
                <Layout onLogout={() => {
                  sessionStorage.removeItem('invoice-auth');
                  sessionStorage.removeItem('invoice-auth-expires-at');
                  setAuthenticated(false);
                }}>
                  <Page />
                </Layout>
              }
            />
          )
        }
      )
      }
    </Routes>
    <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme={theme}
      />
    </>
    
  )
}

export default App
