import { Button } from '@mui/material';
import React from 'react';
import MainLayout from '../layout/Layout';

const handlereload = () => {
  location.reload();
};

const Unauthorized: React.FC = () => {
  return (
    <MainLayout>
      <div
        style={{
          minHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="text-center p-12 bg-gray-100 rounded-lg shadow-lg" style={{ width: '80%' }}>
          <h1 className="text-4xl text-[#496DAF]">Oops! This page has expired!</h1>
          <p className="text-xl text-gray-800 mt-6 mb-6">Please reload the page to resume.</p>
          <Button onClick={handlereload} size="medium" variant="outlined" color="primary" sx={{ gap: 2 }}>
            Reload
          </Button>
        </div>
      </div>
    </MainLayout>
  );
};

export default Unauthorized;
