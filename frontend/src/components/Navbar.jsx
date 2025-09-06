import React, { useEffect, useState } from 'react';
import { Navbar, Nav, Container, Button, NavDropdown } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';

const MediBotNavbar = () => {
  const [userEmail, setUserEmail] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check for user info in localStorage (set during login)
    const token = localStorage.getItem('authToken');
    const email = localStorage.getItem('userEmail');

    if (token && email) {
      setUserEmail(email);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userEmail');
    localStorage.clear();

    setUserEmail(null);
    navigate('/');
  };

  return (
    <Navbar
      bg="light"
      expand="lg"
      className="shadow-sm fixed sticky-top"
      style={{ zIndex: 1000, boxShadow: '0 0 9px rgba(0,0,0,0.1)' }}
    >
      <Container>
        <Navbar.Brand as={Link} to="/" className="fw-bold text-primary">
          MediBridge
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="navbar-nav" />

        <Navbar.Collapse id="navbar-nav">
          <Nav className="ms-auto">
            <Nav.Link as={Link} to="/">Home</Nav.Link>
            <Nav.Link as={Link} to="/features">Features</Nav.Link>
            <Nav.Link as={Link} to="/demo">Demo</Nav.Link>
            <Nav.Link as={Link} to="/feedback">Feedback</Nav.Link>
          </Nav>

          <div className="d-flex ms-lg-3 mt-2 mt-lg-0">
            {!userEmail ? (
              <>
                <Button variant="outline-primary" className="me-2" as={Link} to="/login">
                  Login
                </Button>
                <Button variant="primary" as={Link} to="/register">
                  Sign Up
                </Button>
              </>
            ) : (
              <NavDropdown title={userEmail} id="profile-dropdown" align="end">
                <NavDropdown.Item as={Link} to="/profile">Profile</NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={handleLogout}>Logout</NavDropdown.Item>
              </NavDropdown>
            )}
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default MediBotNavbar;
