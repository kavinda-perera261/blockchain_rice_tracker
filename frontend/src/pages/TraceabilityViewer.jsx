import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Card,
  CardContent,
  Grid,
  Chip,
  TextField,
  Button,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  LocalShipping,
  Agriculture,
  Factory,
  Store,
  CheckCircle
} from '@mui/icons-material';
import axios from 'axios';
import { format } from 'date-fns';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const TraceabilityViewer = () => {
  const { batchId: paramBatchId } = useParams();
  const [batchId, setBatchId] = useState(paramBatchId || '');
  const [batch, setBatch] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchBatchDetails = async (id) => {
    setLoading(true);
    setError(null);

    try {
      const [batchRes, historyRes] = await Promise.all([
        axios.get(`${API_URL}/batches/${id}`),
        axios.get(`${API_URL}/batches/${id}/history`)
      ]);

      setBatch(batchRes.data.data);
      setHistory(historyRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Batch not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramBatchId) {
      fetchBatchDetails(paramBatchId);
    }
  }, [paramBatchId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (batchId.trim()) {
      fetchBatchDetails(batchId.trim());
    }
  };

  const getStakeholderIcon = (role) => {
    const icons = {
      farmer: <Agriculture />,
      collector: <LocalShipping />,
      miller: <Factory />,
      wholesaler: <LocalShipping />,
      retailer: <Store />
    };
    return icons[role] || <CheckCircle />;
  };

  const getStatusColor = (status) => {
    const colors = {
      Harvested: 'success',
      Collected: 'info',
      Milled: 'warning',
      Distributed: 'primary',
      Sold: 'secondary'
    };
    return colors[status] || 'default';
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom color="primary">
          Rice Supply Chain Traceability
        </Typography>

        <Box component="form" onSubmit={handleSearch} sx={{ mt: 3, mb: 4 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={9}>
              <TextField
                fullWidth
                label="Enter Batch ID"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="e.g., PB2024-001"
                required
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                size="large"
                disabled={loading}
              >
                {loading ? <CircularProgress size={24} /> : 'Search'}
              </Button>
            </Grid>
          </Grid>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {batch && (
          <>
            <Card sx={{ mb: 4, bgcolor: 'primary.light', color: 'white' }}>
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Typography variant="subtitle2">Batch ID</Typography>
                    <Typography variant="h6">{batch.batchId}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Typography variant="subtitle2">Type</Typography>
                    <Typography variant="h6">{batch.batchType}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Typography variant="subtitle2">Quantity</Typography>
                    <Typography variant="h6">{batch.quantity} kg</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Typography variant="subtitle2">Status</Typography>
                    <Chip
                      label={batch.status}
                      color={getStatusColor(batch.status)}
                      sx={{ fontWeight: 'bold' }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
              Custody History
            </Typography>

            <Stepper orientation="vertical">
              {history.map((step, index) => (
                <Step key={index} active completed>
                  <StepLabel icon={getStakeholderIcon(step.role)}>
                    <Typography variant="h6">
                      {step.to}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {format(new Date(step.timestamp), 'PPpp')}
                    </Typography>
                  </StepLabel>
                  <StepContent>
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2">
                        <strong>Location:</strong> {step.location}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Remarks:</strong> {step.remarks}
                      </Typography>
                      {step.from && (
                        <Typography variant="body2" color="text.secondary">
                          <strong>From:</strong> {step.from}
                        </Typography>
                      )}
                    </Box>
                  </StepContent>
                </Step>
              ))}
            </Stepper>

            {batch.qualityInspections && batch.qualityInspections.length > 0 && (
              <Box sx={{ mt: 4 }}>
                <Typography variant="h5" gutterBottom>
                  Quality Inspections
                </Typography>
                {batch.qualityInspections.map((inspection, index) => (
                  <Card key={index} sx={{ mb: 2 }}>
                    <CardContent>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={4}>
                          <Typography variant="body2">Grade</Typography>
                          <Chip label={`Grade ${inspection.grade}`} color="primary" />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                          <Typography variant="body2">Status</Typography>
                          <Chip
                            label={inspection.passed ? 'Passed' : 'Failed'}
                            color={inspection.passed ? 'success' : 'error'}
                          />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                          <Typography variant="body2">Inspector</Typography>
                          <Typography variant="body1">
                            {inspection.inspector.substring(0, 10)}...
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            )}
          </>
        )}
      </Paper>
    </Container>
  );
};

export default TraceabilityViewer;
