import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  MenuItem,
  Box,
  CircularProgress,
  Alert
} from '@mui/material';
import { toast } from 'react-toastify';
import QRCode from 'react-qr-code';
import { useWeb3Context } from '../contexts/Web3Context';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const RegisterBatch = () => {
  const { account } = useWeb3Context();
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [formData, setFormData] = useState({
    batchId: '',
    variety: 'Samba',
    quantity: '',
    location: '',
    harvestDate: new Date().toISOString().split('T')[0],
    qualityGrade: 'A',
    fieldNotes: ''
  });

  const paddyVarieties = ['Samba', 'Nadu', 'Keeri Samba', 'Red Nadu', 'Kaluheenati'];

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!account) {
      toast.error('Please connect your wallet first');
      return;
    }

    setLoading(true);

    try {
      // Call API to create batch
      const token = localStorage.getItem('authToken');
      const response = await axios.post(
        `${API_URL}/batches/paddy`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success('Paddy batch created successfully!');
        setQrCode(formData.batchId);

        // Reset form
        setFormData({
          batchId: '',
          variety: 'Samba',
          quantity: '',
          location: '',
          harvestDate: new Date().toISOString().split('T')[0],
          qualityGrade: 'A',
          fieldNotes: ''
        });
      }
    } catch (error) {
      console.error('Error creating batch:', error);
      toast.error(error.response?.data?.message || 'Failed to create batch');
    } finally {
      setLoading(false);
    }
  };

  const downloadQR = () => {
    const svg = document.getElementById('qr-code');
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `batch-${qrCode}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom color="primary">
          Register New Paddy Batch
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Create a new paddy batch to start tracking it through the supply chain
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="Batch ID"
                name="batchId"
                value={formData.batchId}
                onChange={handleChange}
                placeholder="e.g., PB2024-001"
                helperText="Unique identifier for this batch"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                required
                select
                fullWidth
                label="Paddy Variety"
                name="variety"
                value={formData.variety}
                onChange={handleChange}
              >
                {paddyVarieties.map((variety) => (
                  <MenuItem key={variety} value={variety}>
                    {variety}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                type="number"
                label="Quantity (kg)"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                inputProps={{ min: 1 }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                required
                select
                fullWidth
                label="Quality Grade"
                name="qualityGrade"
                value={formData.qualityGrade}
                onChange={handleChange}
              >
                <MenuItem value="A">Grade A - Premium</MenuItem>
                <MenuItem value="B">Grade B - Standard</MenuItem>
                <MenuItem value="C">Grade C - Basic</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                type="date"
                label="Harvest Date"
                name="harvestDate"
                value={formData.harvestDate}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="Location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g., Colombo District"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Field Notes"
                name="fieldNotes"
                value={formData.fieldNotes}
                onChange={handleChange}
                placeholder="Additional information about the harvest..."
              />
            </Grid>

            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                sx={{ py: 1.5 }}
              >
                {loading ? <CircularProgress size={24} /> : 'Register Batch'}
              </Button>
            </Grid>
          </Grid>
        </Box>

        {qrCode && (
          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Alert severity="success" sx={{ mb: 2 }}>
              Batch registered successfully! Scan this QR code for traceability.
            </Alert>
            <Box sx={{ p: 3, bgcolor: 'white', display: 'inline-block' }}>
              <QRCode
                id="qr-code"
                value={`${window.location.origin}/trace/${qrCode}`}
                size={200}
              />
            </Box>
            <Box sx={{ mt: 2 }}>
              <Button variant="outlined" onClick={downloadQR}>
                Download QR Code
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default RegisterBatch;
