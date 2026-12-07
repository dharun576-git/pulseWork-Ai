import { Outlet, useLoaderData,Navigate, useLocation } from "react-router"

const ProtectedRouter=()=>{
    const location=useLocation()
    const isAuthenticated=localStorage.getItem('Token')

    if(!isAuthenticated){
        return <Navigate to="/login" replace state={{from: location}} />
    }
    return <Outlet />


}

export default ProtectedRouter