import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useSession } from './data/StoreProvider'
import Board from './pages/Board'
import CheckItems from './pages/CheckItems'
import CustomerDetail from './pages/CustomerDetail'
import Customers from './pages/Customers'
import Dashboard from './pages/Dashboard'
import DealDetail from './pages/DealDetail'
import Login from './pages/Login'
import Settings from './pages/Settings'
import Users from './pages/Users'

const ExecOnly = () => <p>หน้านี้สำหรับผู้บริหารเท่านั้น</p>

export default function App() {
  const me = useSession()
  if (!me) return <Login />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="board" element={<Board />} />
        <Route path="deals/:id" element={<DealDetail />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="check-items" element={<CheckItems />} />
        <Route path="settings" element={me.role === 'exec' ? <Settings /> : <ExecOnly />} />
        <Route path="users" element={me.role === 'exec' ? <Users /> : <ExecOnly />} />
        <Route path="*" element={<p>ไม่พบหน้านี้</p>} />
      </Route>
    </Routes>
  )
}
