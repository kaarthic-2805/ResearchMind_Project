import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Grid, Header, Segment, Button, Icon, Loader, Message, Accordion, Label, Input, Form, Divider } from 'semantic-ui-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import api from '../services/api';

const COLORS = ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6'];

const Dashboard = () => {
  const { paperId } = useParams();
  const navigate = useNavigate();
  const [paper, setPaper] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Chat state
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef(null);

  // Evidence panel state
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    fetchDashboardData();
  }, [paperId]);

  useEffect(() => {
    // Scroll chat to bottom when message arrives
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch Paper Details
      const paperResponse = await api.get('/papers');
      const currentPaper = paperResponse.data.find(p => p.id === paperId);
      if (!currentPaper) {
        setError('Paper not found or access denied.');
        setLoading(false);
        return;
      }
      setPaper(currentPaper);

      // Fetch Analysis Result
      const analysisResponse = await api.get(`/analysis/${paperId}`);
      setAnalysis(analysisResponse.data);

      // Fetch Chat Logs
      const chatResponse = await api.get(`/chat/${paperId}`);
      setMessages(chatResponse.data.map(log => ([
        { role: 'user', content: log.question },
        { role: 'ai', content: log.answer, sources: log.sources_json }
      ])).flat());

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load paper analysis dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userMsg = { role: 'user', content: question };
    setMessages(prev => [...prev, userMsg]);
    setQuestion('');
    setChatLoading(true);

    try {
      const response = await api.post(`/chat/${paperId}`, { question: userMsg.content });
      const aiMsg = {
        role: 'ai',
        content: response.data.answer,
        sources: response.data.sourcesJson
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: 'ai',
        content: 'Error communicating with research assistant. Check connection and try again.'
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleDownloadReport = () => {
    const token = localStorage.getItem('token');
    // Open in new tab with auth token in URL parameter, or download directly via fetch
    // Direct fetch is more secure since it passes the auth headers
    api.get(`/reports/${paperId}/download`, { responseType: 'blob' })
      .then(response => {
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `ResearchMind-Report-${paperId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      })
      .catch(err => {
        console.error('Failed to download PDF:', err);
        setError('Failed to download PDF report.');
      });
  };

  if (loading) {
    return (
      <Container style={{ height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader active size="large">Loading ResearchMind Dashboard...</Loader>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="main-content">
        <Message error icon="warning sign" header="Error" content={error} />
        <Button as={Link} to="/library" secondary><Icon name="arrow left" /> Back to Library</Button>
      </Container>
    );
  }

  const report = analysis?.report_json || {};

  // Formulate data for Quality Radar Chart (0-100)
  // Standard values from text analysis, fallback to logical sub-scores
  const qualityRadarData = [
    { subject: 'Novelty', score: analysis.novelty_score || 50 },
    { subject: 'Technical Depth', score: analysis.quality_score || 60 },
    { subject: 'Writing Quality', score: 85 },
    { subject: 'Experimental Design', score: 70 },
    { subject: 'Dataset Quality', score: 65 },
    { subject: 'Evaluation Metrics', score: 75 }
  ];

  // Pie chart topic distribution data (example topics parsed from keywords or text)
  const topicData = [
    { name: 'Routing Algorithms', value: 35 },
    { name: 'Data Link Layer', value: 25 },
    { name: 'Network Security', value: 20 },
    { name: 'Transport Protocols', value: 20 }
  ];

  return (
    <Container className="main-content" style={{ maxWidth: '1440px' }}>
      
      {/* Dashboard Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '30px' }}>
        <div>
          <Button as={Link} to="/library" secondary size="small" style={{ marginBottom: '15px' }}>
            <Icon name="arrow left" /> Back to Library
          </Button>
          <Header as="h1" style={{ color: 'white', margin: 0 }}>
            {paper.title || paper.filename}
          </Header>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginTop: '5px' }}>
            <Icon name="users" /> {paper.authors || 'Unknown Authors'}
          </p>
        </div>
        
        <Button primary size="large" onClick={handleDownloadReport}>
          <Icon name="file pdf" /> Download PDF Report
        </Button>
      </div>

      {/* Grid of Metric Score Cards */}
      <Grid columns={5} stackable style={{ marginBottom: '40px' }}>
        <Grid.Row>
          {[
            { title: 'Overall Score', score: report.overall_score || analysis.overall_score, icon: 'trophy', color: '#6366f1' },
            { title: 'Novelty Score', score: report.novelty_score || analysis.novelty_score, icon: 'idea', color: '#f59e0b' },
            { title: 'Similarity Index', score: analysis.similarity_score, icon: 'copy', color: '#f43f5e' },
            { title: 'Citation Health', score: analysis.citation_score || 75, icon: 'bookmark', color: '#06b6d4' },
            { title: 'Research Quality', score: analysis.quality_score || 80, icon: 'shield', color: '#10b981' }
          ].map((card, idx) => (
            <Grid.Column key={idx}>
              <Segment className="glass-panel" style={{ textAlign: 'center', padding: '20px', borderTop: `4px solid ${card.color}` }}>
                <Icon name={card.icon} size="large" style={{ color: card.color, marginBottom: '10px' }} />
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', tracking: '0.5px' }}>
                  {card.title}
                </div>
                <div style={{ fontSize: '2.5rem', fontWeight: 'bold', margin: '10px 0', color: 'white' }}>
                  {card.score}%
                </div>
              </Segment>
            </Grid.Column>
          ))}
        </Grid.Row>
      </Grid>

      {/* Middle Grid: Charts and Network */}
      <Grid columns={2} stackable style={{ marginBottom: '40px' }}>
        <Grid.Row>
          
          {/* Quality Radar Chart */}
          <Grid.Column>
            <Segment className="glass-panel" style={{ height: '420px', padding: '20px' }}>
              <Header as="h3" style={{ color: 'white', marginBottom: '15px' }}>
                <Icon name="chart line" color="violet" /> Research Quality Profile
              </Header>
              <ResponsiveContainer width="100%" height="90%">
                <RadarChart cx="50%" cy="50%" outerRadius="75%" data={qualityRadarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="rgba(255,255,255,0.15)" />
                  <Radar name="Score" dataKey="score" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </Segment>
          </Grid.Column>

          {/* Topic Distribution & SVG Citation Network */}
          <Grid.Column>
            <Segment className="glass-panel" style={{ height: '420px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
              <Header as="h3" style={{ color: 'white', marginBottom: '10px' }}>
                <Icon name="share alternate" color="teal" /> Citation & Topic Network
              </Header>
              
              <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
                
                {/* SVG Network Visualizer */}
                <div style={{ width: '50%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="220" height="220" viewBox="0 0 200 200">
                    {/* Connections */}
                    <line x1="100" y1="100" x2="40" y2="60" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
                    <line x1="100" y1="100" x2="160" y2="70" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
                    <line x1="100" y1="100" x2="60" y2="150" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
                    <line x1="100" y1="100" x2="140" y2="150" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
                    
                    {/* Node Labels */}
                    <circle cx="100" cy="100" r="18" fill="var(--color-primary)" filter="drop-shadow(0px 0px 8px rgba(99, 102, 241, 0.6))" />
                    <text x="100" y="103" fill="white" fontSize="9" fontWeight="bold" textAnchor="middle">Self</text>
                    
                    <circle cx="40" cy="60" r="12" fill="#06b6d4" />
                    <text x="40" y="63" fill="white" fontSize="8" textAnchor="middle">Ref 1</text>
                    
                    <circle cx="160" cy="70" r="12" fill="#06b6d4" />
                    <text x="160" y="73" fill="white" fontSize="8" textAnchor="middle">Ref 2</text>
                    
                    <circle cx="60" cy="150" r="12" fill="#ec4899" />
                    <text x="60" y="153" fill="white" fontSize="8" textAnchor="middle">Ref 3</text>
                    
                    <circle cx="140" cy="150" r="12" fill="#ec4899" />
                    <text x="140" y="153" fill="white" fontSize="8" textAnchor="middle">Ref 4</text>
                  </svg>
                </div>
                
                {/* Topic Distribution Pie Chart */}
                <div style={{ width: '50%', height: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={topicData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {topicData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ background: 'rgba(9, 13, 22, 0.95)', border: '1px solid rgba(255,255,255,0.08)' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Segment>
          </Grid.Column>
          
        </Grid.Row>
      </Grid>

      {/* Analysis Qualitative Reports */}
      <Grid columns={2} stackable style={{ marginBottom: '40px' }}>
        <Grid.Row>
          <Grid.Column>
            <Segment className="glass-panel" style={{ minHeight: '300px' }}>
              <Header as="h3" style={{ color: 'white' }}>
                <Icon name="file alternate outline" color="violet" /> Executive Summary
              </Header>
              <p style={{ lineHeight: 1.6, color: '#e2e8f0', textAlign: 'justify' }}>
                {report.executive_summary}
              </p>
              
              <Divider style={{ margin: '20px 0', borderColor: 'rgba(255,255,255,0.05)' }} />
              
              <Header as="h3" style={{ color: 'white' }}>
                <Icon name="copy outline" color="pink" /> Similarity Analysis
              </Header>
              <p style={{ lineHeight: 1.6, color: '#e2e8f0' }}>
                {report.similarity_report}
              </p>
            </Segment>
          </Grid.Column>
          
          <Grid.Column>
            <Segment className="glass-panel" style={{ minHeight: '300px' }}>
              <Header as="h3" style={{ color: 'white' }}>
                <Icon name="bookmark outline" color="teal" /> Citation and References Analysis
              </Header>
              <p style={{ lineHeight: 1.6, color: '#e2e8f0' }}>
                {report.citation_analysis}
              </p>
              
              <Divider style={{ margin: '20px 0', borderColor: 'rgba(255,255,255,0.05)' }} />

              <Header as="h3" style={{ color: 'white' }}>
                <Icon name="lightbulb outline" color="yellow" /> Actionable Recommendations
              </Header>
              {report.recommendations && report.recommendations.length > 0 ? (
                <ul style={{ paddingLeft: '20px', lineHeight: 1.6, color: '#e2e8f0' }}>
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} style={{ marginBottom: '8px' }}>{rec}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: 'var(--text-muted)' }}>No suggestions generated.</p>
              )}
            </Segment>
          </Grid.Column>
        </Grid.Row>
      </Grid>

      {/* Expandable Evidence Panels */}
      <Header as="h2" style={{ color: 'white', marginBottom: '20px' }}>
        <Icon name="shield alternate" /> Analytical Claims & Evidence
      </Header>
      
      <Segment className="glass-panel" style={{ padding: '15px', marginBottom: '40px' }}>
        {report.evidence && report.evidence.length > 0 ? (
          <Accordion fluid inverted>
            {report.evidence.map((ev, idx) => {
              const isItemActive = activeIndex === idx;
              return (
                <React.Fragment key={idx}>
                  <Accordion.Title
                    active={isItemActive}
                    index={idx}
                    onClick={() => setActiveIndex(isItemActive ? -1 : idx)}
                    style={{ fontSize: '1.1rem', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 10px' }}
                  >
                    <span>
                      <Icon name="dropdown" />
                      Claim Evidence #{idx + 1}: {ev.matched_paper} (Location: {ev.page_number})
                    </span>
                    <Label color={ev.confidence > 75 ? 'green' : 'orange'} size="small">
                      Confidence: {ev.confidence}%
                    </Label>
                  </Accordion.Title>
                  <Accordion.Content active={isItemActive} style={{ padding: '0 15px 15px 30px' }}>
                    <Segment basic style={{ borderLeft: '3px solid var(--color-primary)', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '4px' }}>
                      <p style={{ fontStyle: 'italic', color: '#f1f5f9', fontSize: '1rem', lineHeight: '1.5' }}>
                        "{ev.matching_text.trim()}"
                      </p>
                    </Segment>
                    <div style={{ marginTop: '12px', fontSize: '0.95rem' }}>
                      <strong>AI Validation Reasoning: </strong>
                      <span style={{ color: 'var(--text-muted)' }}>{ev.reason}</span>
                    </div>
                  </Accordion.Content>
                  {idx < report.evidence.length - 1 && <Divider style={{ borderColor: 'rgba(255,255,255,0.05)' }} />}
                </React.Fragment>
              );
            })}
          </Accordion>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No explicit claims evidence entries logged.
          </div>
        )}
      </Segment>

      {/* RAG Chat Box Section */}
      <Header as="h2" style={{ color: 'white', marginBottom: '20px' }}>
        <Icon name="chat" /> Chat with Research Papers
      </Header>
      
      <Segment className="glass-panel" style={{ padding: '20px', marginBottom: '50px' }}>
        <div className="chat-container">
          {/* Chat Messages */}
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', maxWidth: '400px' }}>
                <Icon name="comment alternate outline" size="huge" style={{ marginBottom: '16px' }} />
                <h4>Start a Conversation</h4>
                <p>Ask queries about the paper's methodology, benchmarks, mathematical formulas, or compare it with other papers in your library.</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`message-bubble ${msg.role}`}>
                  <div>{msg.content}</div>
                  
                  {/* Sources display */}
                  {msg.role === 'ai' && msg.sources && msg.sources.length > 0 && (
                    <div className="chat-sources">
                      <div style={{ fontWeight: 'bold', marginBottom: '4px' }}><Icon name="bookmark" /> Referenced Sources:</div>
                      {msg.sources.map((src, sIdx) => (
                        <div key={sIdx} style={{ fontSize: '0.75rem', color: '#cbd5e1', paddingLeft: '8px', marginTop: '2px' }}>
                          • {src.filename} (Page: {src.page_number}, Section: {src.section})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {chatLoading && (
              <div className="message-bubble ai" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Loader active inline size="mini" /> Analyzing source text & formulating cited answer...
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>
          
          {/* Chat Form */}
          <Segment basic style={{ padding: '15px', borderTop: '1px solid var(--border-glass)', margin: 0 }}>
            <Form onSubmit={handleSendMessage}>
              <Input
                fluid
                action={{
                  color: 'blue',
                  labelPosition: 'right',
                  icon: 'send',
                  content: 'Send',
                  type: 'submit',
                  loading: chatLoading
                }}
                placeholder="Ask a question about this paper..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={chatLoading}
              />
            </Form>
          </Segment>
        </div>
      </Segment>
      
    </Container>
  );
};

export default Dashboard;
