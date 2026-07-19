import React, { useState } from 'react';
import { Form, Button, Message, Grid, Header, Segment, Icon } from 'semantic-ui-react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/auth/register', { name, email, password });
      navigate('/login', { state: { message: 'Registration successful! Please login.' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Grid textAlign="center" style={{ height: '80vh' }} verticalAlign="middle">
      <Grid.Column style={{ maxWidth: 450 }}>
        <Header as="h2" textAlign="center" className="gradient-text" style={{ fontSize: '2.2rem', marginBottom: '24px' }}>
          <Icon name="signup" /> Create an Account
        </Header>
        <Segment className="glass-panel" style={{ padding: '30px' }}>
          <Form size="large" onSubmit={handleRegister} error={!!error} loading={loading}>
            {error && <Message error content={error} />}
            
            <Form.Input
              fluid
              icon="user"
              iconPosition="left"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            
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
              Sign Up
            </Button>
          </Form>
          <div style={{ marginTop: '20px', color: '#94a3b8' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#6366f1', fontWeight: 'bold' }}>
              Sign In
            </Link>
          </div>
        </Segment>
      </Grid.Column>
    </Grid>
  );
};

export default Register;
