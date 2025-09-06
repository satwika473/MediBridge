import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Login.css'
const LoginForm = () => {
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
      const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };
    // Add this


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
      

        try {
            const response = await axios.post('http://localhost:5000/login', {
                email: form.email,
                password: form.password,
            }, { withCredentials: true });

            const { token } = response.data;
            // Optional: Save token to localStorage
            localStorage.setItem('authToken', token);
localStorage.setItem('userEmail', form.email);

            setSuccess('Login successful!');
            setForm({ email: '', password: '' });
              navigate('/'); 
        } catch (err) {
            console.error('Login error:', err);
            setError(err.response?.data?.error || 'Login failed');
        }
    };

    return (
        <div className="login-container">
        <div className="login-card">
            <h2>Login</h2>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Email</label>
                    <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="form-group">
                    <label>Password</label>
                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        required
                    />
                </div>

                <button type="submit" className="submit-btn">Login</button>
            </form>

            {error && <div className="error-msg">{error}</div>}
            {success && <div className="success-msg">{success}</div>}
        </div>
        </div>
    );
};

export default LoginForm;
