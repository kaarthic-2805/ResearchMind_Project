import React, { useState, useEffect } from 'react';
import { Form, Button, Message, Grid, Header, Segment, Icon } from 'semantic-ui-react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import api from '../services/api';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMsg(location.state.message);
    }
  }, [location]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter email and password.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      navigate('/library');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Grid textAlign="center" style={{ height: '80vh' }} verticalAlign="middle">
      <Grid.Column style={{ maxWidth: 450 }}>
        <Header as="h2" textAlign="center" className="gradient-text" style={{ fontSize: '2.2rem', marginBottom: '24px' }}>
          <Icon name="sign-in" /> Sign In to ResearchMind
        </Header>
        <Segment className="glass-panel" style={{ padding: '30px' }}>
          <Form size="large" onSubmit={handleLogin} error={!!error} loading={loading}>
            {successMsg && <Message success header="Success" content={successMsg} style={{ display: 'block' }} />}
            {error && <Message error content={error} />}
            
            <Form.Input
              fluid
              icon="mail"
              iconPosition="left"
              placeholder="E-mail address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            
            <Form.Input
              fluid
              icon="lock"
              iconPosition="left"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button primary fluid size="large" type="submit" style={{ marginTop: '16px' }}>
              Login
            </Button>
          </Form>
          <div style={{ marginTop: '20px', color: '#94a3b8' }}>
            New to ResearchMind?{' '}
            <Link to="/register" style={{ color: '#6366f1', fontWeight: 'bold' }}>
              Sign Up
            </Link>
          </div>
        </Segment>
      </Grid.Column>
    </Grid>
  );
};

export default Login;
