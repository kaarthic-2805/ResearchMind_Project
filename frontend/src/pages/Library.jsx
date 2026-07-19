import React, { useState, useEffect } from 'react';
import { Container, Header, Segment, Table, Button, Icon, Loader, Message, Label, Divider } from 'semantic-ui-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Library = () => {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingIds, setAnalyzingIds] = useState({});
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPapers();
  }, []);

  const fetchPapers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/papers');
      setPapers(response.data);
    } catch (err) {
      setError('Failed to fetch papers library.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
        setError('Only PDF files are supported.');
        return;
      }
      setSelectedFile(file);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      await api.post('/papers/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setSelectedFile(null);
      fetchPapers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload paper.');
    } finally {
      setUploading(false);
    }
  };

  const handleRunAnalysis = async (paperId) => {
    setAnalyzingIds((prev) => ({ ...prev, [paperId]: true }));
    setError('');

    // Optimistically update status to analyzing in the UI
    setPapers((prevPapers) =>
      prevPapers.map((p) => (p.id === paperId ? { ...p, status: 'analyzing' } : p))
    );

    try {
      await api.post(`/analysis/${paperId}`);
      fetchPapers();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to analyze paper ${paperId}.`);
      setPapers((prevPapers) =>
        prevPapers.map((p) => (p.id === paperId ? { ...p, status: 'failed' } : p))
      );
    } finally {
      setAnalyzingIds((prev) => ({ ...prev, [paperId]: false }));
    }
  };

  const handleDelete = async (paperId) => {
    if (!window.confirm('Are you sure you want to delete this paper and all of its analysis?')) {
      return;
    }
    try {
      await api.delete(`/papers/${paperId}`);
      setPapers((prev) => prev.filter((p) => p.id !== paperId));
    } catch (err) {
      setError('Failed to delete paper.');
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'completed':
        return <Label color="green"><Icon name="check" /> Ready</Label>;
      case 'analyzing':
        return <Label color="blue"><Loader active inline size="mini" style={{ marginRight: '8px' }} /> Analyzing</Label>;
      case 'failed':
        return <Label color="red"><Icon name="warning" /> Failed</Label>;
      default:
        return <Label color="grey"><Icon name="info" /> Ingested</Label>;
    }
  };

  return (
    <Container className="main-content">
      <Header as="h1" className="gradient-text" style={{ fontSize: '2.5rem', marginBottom: '30px' }}>
        <Icon name="book" /> Research Paper Library
      </Header>

      {error && <Message error content={error} />}

      {/* Upload Dropzone Section */}
      <Segment className="glass-panel" style={{ padding: '30px', marginBottom: '40px', borderStyle: 'dashed', borderWidth: '2px', borderColor: 'rgba(99, 102, 241, 0.4)' }}>
        <div style={{ textAlign: 'center', cursor: 'pointer' }}>
          <Icon name="cloud upload" size="massive" style={{ color: 'var(--color-primary)', marginBottom: '16px' }} />
          <Header as="h3" style={{ color: 'var(--text-main)' }}>Drag & Drop PDF or Click to Select</Header>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Only standard academic papers in PDF format (Max 10MB)</p>
          
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
            id="file-upload-input"
          />
          <label htmlFor="file-upload-input" className="ui secondary button" style={{ display: 'inline-block', cursor: 'pointer' }}>
            Choose File
          </label>
          
          {selectedFile && (
            <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <Icon name="file pdf" color="red" />
              <strong>{selectedFile.name}</strong> ({Math.round(selectedFile.size / 1024)} KB)
              <Button primary onClick={handleUpload} loading={uploading} style={{ marginLeft: '10px' }}>
                Upload & Ingest
              </Button>
            </div>
          )}
        </div>
      </Segment>

      {/* Papers Table */}
      <Header as="h2" style={{ color: 'var(--text-main)', marginBottom: '20px' }}>Your Research Papers</Header>
      <Segment className="glass-panel" style={{ padding: '0px', overflow: 'hidden' }}>
        {loading ? (
          <Segment basic style={{ padding: '50px' }}>
            <Loader active size="medium">Loading papers...</Loader>
          </Segment>
        ) : papers.length === 0 ? (
          <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Icon name="folder open outline" size="huge" style={{ marginBottom: '16px' }} />
            <Header as="h3" style={{ color: 'var(--text-muted)' }}>No Papers Uploaded Yet</Header>
            <p>Upload a PDF above to begin multi-agent research analysis.</p>
          </div>
        ) : (
          <Table celled inverted style={{ margin: 0, background: 'transparent', border: 'none' }}>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell>Filename / Title</Table.HeaderCell>
                <Table.HeaderCell>Authors</Table.HeaderCell>
                <Table.HeaderCell>Upload Date</Table.HeaderCell>
                <Table.HeaderCell>Status</Table.HeaderCell>
                <Table.HeaderCell textAlign="center">Actions</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {papers.map((paper) => (
                <Table.Row key={paper.id}>
                  <Table.Cell>
                    <div style={{ fontWeight: 'bold', fontSize: '1rem', color: 'white' }}>
                      {paper.title || paper.filename}
                    </div>
                    {paper.title && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        File: {paper.filename}
                      </div>
                    )}
                  </Table.Cell>
                  <Table.Cell>{paper.authors || 'Pending Analysis'}</Table.Cell>
                  <Table.Cell>{new Date(paper.upload_date).toLocaleDateString()}</Table.Cell>
                  <Table.Cell>{getStatusLabel(paper.status)}</Table.Cell>
                  <Table.Cell textAlign="center">
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', alignItems: 'center' }}>
                      {paper.status === 'completed' && (
                        <Button
                          color="blue"
                          icon
                          labelPosition="left"
                          onClick={() => navigate(`/dashboard/${paper.id}`)}
                          style={{ margin: 0, background: 'var(--color-primary)', color: 'white' }}
                        >
                          <Icon name="dashboard" /> Dashboard
                        </Button>
                      )}

                      {(paper.status === 'ingested' || paper.status === 'failed' || paper.status === 'completed') && (
                        <Button
                          secondary
                          icon
                          labelPosition="left"
                          onClick={() => handleRunAnalysis(paper.id)}
                          loading={analyzingIds[paper.id]}
                          style={{ margin: 0 }}
                        >
                          <Icon name="play" /> Run CrewAI
                        </Button>
                      )}

                      {paper.status === 'analyzing' && (
                        <Button disabled icon labelPosition="left" style={{ margin: 0 }}>
                          <Icon name="hourglass half" /> Running...
                        </Button>
                      )}

                      <Button
                        color="red"
                        icon
                        onClick={() => handleDelete(paper.id)}
                        disabled={paper.status === 'analyzing'}
                        style={{ margin: 0 }}
                      >
                        <Icon name="trash" />
                      </Button>
                    </div>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        )}
      </Segment>
    </Container>
  );
};

export default Library;
