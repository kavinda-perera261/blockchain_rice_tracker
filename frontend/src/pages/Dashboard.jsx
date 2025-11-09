import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  Chip
} from '@mui/material';
import {
  Agriculture,
  Inventory,
  LocalShipping,
  TrendingUp
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const [statsRes, batchesRes] = await Promise.all([
        axios.get(`${API_URL}/analytics/overview`),
        axios.get(`${API_URL}/batches/user/${user.walletAddress}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setStats(statsRes.data.data);
      setBatches(batchesRes.data.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color }) => (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography color="text.secondary" gutterBottom variant="body2">
              {title}
            </Typography>
            <Typography variant="h4" component="div">
              {value}
            </Typography>
          </Box>
          <Box
            sx={{
              bgcolor: `${color}.light`,
              color: `${color}.main`,
              p: 2,
              borderRadius: 2
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Welcome back, {user?.name}! Here's your supply chain overview.
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Batches"
            value={stats.totalBatches || 0}
            icon={<Inventory />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Paddy Batches"
            value={stats.totalPaddy || 0}
            icon={<Agriculture />}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Rice Batches"
            value={stats.totalRice || 0}
            icon={<LocalShipping />}
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Stakeholders"
            value={stats.totalStakeholders || 0}
            icon={<TrendingUp />}
            color="info"
          />
        </Grid>
      </Grid>

      {user?.role === 'farmer' && (
        <Box sx={{ mb: 3 }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/register-batch')}
          >
            Register New Batch
          </Button>
        </Box>
      )}

      <Paper elevation={2} sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          My Batches
        </Typography>
        {loading ? (
          <Typography>Loading...</Typography>
        ) : batches.length === 0 ? (
          <Typography color="text.secondary">No batches found</Typography>
        ) : (
          <List>
            {batches.slice(0, 10).map((batch) => (
              <ListItem
                key={batch.batchId}
                button
                onClick={() => navigate(`/trace/${batch.batchId}`)}
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              >
                <ListItemText
                  primary={batch.batchId}
                  secondary={`${batch.quantity} kg - ${batch.variety || batch.riceType}`}
                />
                <Chip label={batch.status} color="primary" size="small" />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </Container>
  );
};

export default Dashboard;
