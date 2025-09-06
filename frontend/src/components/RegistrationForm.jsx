import React, { useState, useMemo } from 'react';
import axios from 'axios';

import './Login.css'
import { div } from 'framer-motion/client';

const RegistrationForm = () => {
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        dob: '',
        residential: '',
        permanent: '',
        role: 'user',
        specialization: '',
        qualifications: '',
        licenseNumber: '',
        yearsOfExperience: '',
        clinicName: '',
        clinicAddress: '',
        consultationModes: '', // comma separated
        availabilityNote: ''
    });

    const [sameAddress, setSameAddress] = useState(false);
    const [file, setFile] = useState(null);
    const [showUserList, setShowUserList] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleCheckbox = () => {
        const newSame = !sameAddress;
        setSameAddress(newSame);

        if (newSame) {
            setForm(prev => ({
                ...prev,
                permanent: prev.residential,
            }));
        }
    };

    const isDoctor = useMemo(()=>form.role === 'doctor',[form.role]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        const formData = new FormData();
        formData.append('name', form.name);
        formData.append('email', form.email);
        formData.append('password', form.password);  // Is this included? 
        if (!isDoctor) {
            formData.append('dob', form.dob);
            formData.append('residential', form.residential);
            formData.append('permanent', form.permanent);
        }
        formData.append('role', form.role);
        if (isDoctor) {
            formData.append('specialization', form.specialization);
            formData.append('qualifications', form.qualifications);
            formData.append('licenseNumber', form.licenseNumber);
            formData.append('yearsOfExperience', form.yearsOfExperience);
            formData.append('clinicName', form.clinicName);
            formData.append('clinicAddress', form.clinicAddress);
            formData.append('consultationModes', form.consultationModes);
            formData.append('availabilityNote', form.availabilityNote);
        }
        if (file) formData.append('file', file);

        try {
            await axios.post('http://localhost:5000/register', formData, { withCredentials: true });
            alert('Registered successfully');
            setShowUserList(true);
            setForm({
                name: '',
                email: '',
                password: '',
                dob: '',
                residential: '',
                permanent: '',
                role: 'user',
                specialization: '',
                qualifications: '',
                licenseNumber: '',
                yearsOfExperience: '',
                clinicName: '',
                clinicAddress: '',
                consultationModes: '',
                availabilityNote: ''
            });
            setSameAddress(false);
            setFile(null);
        } catch (err) {
            console.error(err);
            alert('Error submitting form', err);
        }
    };

    return (
        <div className="login-container">
        <div className="login-card">
            <h2>Register Now</h2>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                        className="form-input"
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Role</label>
                    <select className="form-input" name="role" value={form.role} onChange={handleChange}>
                        <option value="user">Patient / User</option>
                        <option value="doctor">Doctor</option>
                    </select>
                </div>

                <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                        className="form-input"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                        className="form-input"
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        required
                    />
                </div>

                {!isDoctor && (
                  <>
                  <div className="form-group">
                      <label className="form-label">Date of Birth</label>
                      <input
                          className="form-input"
                          type="date"
                          name="dob"
                          value={form.dob}
                          onChange={handleChange}
                          required={!isDoctor}
                      />
                  </div>
                  <div className="form-group">
                      <label className="form-label">Residential Address</label>
                      <textarea
                          className="form-input"
                          name="residential"
                          value={form.residential}
                          onChange={handleChange}
                          required={!isDoctor}
                      />
                  </div>
                  <div className="checkbox-group">
                      <input
                          type="checkbox"
                          checked={sameAddress}
                          onChange={handleCheckbox}
                          disabled={isDoctor}
                      />
                      <label>Same as Residential Address</label>
                  </div>
                  <div className="form-group">
                      <label className="form-label">Permanent Address</label>
                      <textarea
                          className="form-input"
                          name="permanent"
                          value={form.permanent}
                          onChange={handleChange}
                          required={!isDoctor}
                      />
                  </div>
                  </>
                )}

                <div className="form-group">
                    <label className="form-label">Upload Profile {isDoctor ? '(optional)' : ''}</label>
                    <input
                        className="form-input"
                        type="file"
                        onChange={(e) => setFile(e.target.files[0])}
                        required={!isDoctor}
                    />
                </div>

                {isDoctor && (
                    <>
                    <hr />
                    <h3>Doctor Profile</h3>
                    <div className="form-group">
                        <label className="form-label">Specialization</label>
                        <input className="form-input" name="specialization" value={form.specialization} onChange={handleChange} required={isDoctor} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Qualifications</label>
                        <input className="form-input" name="qualifications" value={form.qualifications} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">License Number</label>
                        <input className="form-input" name="licenseNumber" value={form.licenseNumber} onChange={handleChange} required={isDoctor} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Years of Experience</label>
                        <input className="form-input" type="number" name="yearsOfExperience" value={form.yearsOfExperience} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Clinic Name</label>
                        <input className="form-input" name="clinicName" value={form.clinicName} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Clinic Address</label>
                        <textarea className="form-input" name="clinicAddress" value={form.clinicAddress} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Consultation Modes (comma separated)</label>
                        <input className="form-input" name="consultationModes" value={form.consultationModes} onChange={handleChange} placeholder="in-person, telehealth" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Availability Note</label>
                        <textarea className="form-input" name="availabilityNote" value={form.availabilityNote} onChange={handleChange} placeholder="Weekdays 9-5, Sat mornings" />
                    </div>
                    </>
                )}

                <button type="submit" className="submit-btn">
                    Submit Registration
                </button>
            </form>

        </div>
        </div>
    );
};

export default RegistrationForm;
