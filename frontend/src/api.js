import axios from "axios";

let apiUri = import.meta.env.Vite_API_URL;
const api=axios.create({baseURL: apiUri})

api.interceptors.request.use((config)=>{
    const token=localStorage.getItem("Token")
    if(token) config.headers.Authorization=`Bearer ${token}`
    return config
})



export default api