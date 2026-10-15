import React, { useState, useEffect } from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import { Code } from '@mui/icons-material';
import JsonEditorDialog from '../ui/JsonEditorDialog';
import { DocumentMetadata } from '../../models/DocumentMetadataModel';

// Interface to match the FormData structure from skyslopeDialogBox.tsx
interface CommercialLease {
  commencementDate: string;
  endingDate: string;
  renewalOption: string;
  purchaseOption: string;
  sizeType: string;
  size: number;
}

interface FormData {
  agentId: string;
  agentName: string;
  agentEmail: string;
  sellers: Array<{
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
    company: string | null;
    isTrustCompanyOrOtherEntity: boolean;
  }>;
  mlsNumber: string;
  portalEmail: string;
  statusId: number;
  status: string;
  officeGuid: string;
  checklistType: string;
  escrowNumber: string;
  escrowClosingDate: string;
  actualClosingDate: string;
  contractAcceptanceDate: string;
  listingDate: string;
  expirationDate: string;
  source: string;
  dealType: string;
  saleTypeId: number;
  listingPrice: number;
  salePrice: number;
  isOfficeLead: boolean;
  coBrokerCompany: string;
  property: {
    streetNumber: string;
    streetAddress: string;
    unit: string;
    city: string;
    county: string;
    state: string;
    zip: string;
    yearBuilt: number;
  };
  commission: {
    listingCommissionPercent: number;
    saleCommissionPercent: number;
    otherDeductions: number;
    personalDeal: boolean;
    commissionBreakdownDetails: string;
    officeGrossCommissionOnSale: number;
    listingCommissionAmount: number | null;
    saleCommissionAmount: number | null;
    transactionCoordinatorFee: number;
  };
  commissionReferral: {
    amount: number;
    percent: number | null;
  };
  earnestMoneyDeposit: {
    depositAmount: number;
    additionalDepositAmount: number | null;
  };
  buyers: Array<{
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
    company: string | null;
    isTrustCompanyOrOtherEntity: boolean;
  }>;
  titleContact: {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
    company: string;
  };
  escrowContact: {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
    company: string;
  };
  otherSideAgentContact: {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
    company: string;
  };
  commissionSplits: Array<{
    agentGuid: string;
    amount: number | null;
    percentage: number | null;
  }>;
  commercialLease: CommercialLease;
}

interface SkySlopeTransactionDisplayProps {
  documentMetadata: DocumentMetadata;
}

const SkySlopeTransactionDisplay: React.FC<SkySlopeTransactionDisplayProps> = ({ documentMetadata }) => {
  const [formData, setFormData] = useState<FormData | null>(null);
  const [openJsonEditor, setOpenJsonEditor] = useState(false);

  // Load data from localStorage on component mount
  useEffect(() => {
    const loadData = () => {
      const savedData = localStorage.getItem('skyslope-form-data');
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          // Merge parsed data with predefined data to ensure all fields are present
          const predefinedData = {
            agentId: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
            agentName: 'John Doe',
            agentEmail: 'john.doe@example.com',
            mlsNumber: '564815',
            portalEmail: 'test@example.com',
            statusId: 59,
            status: 'Pending',
            officeGuid: '31801959-affa-4725-8b37-72aeb60f46f3',
            checklistType: 'Referral',
            escrowNumber: '',
            escrowClosingDate: '2025-07-01T00:00:00',
            actualClosingDate: '',
            contractAcceptanceDate: '2025-01-13T00:00:00',
            listingDate: '2025-01-15T00:00:00',
            expirationDate: '2025-12-31T00:00:00',
            source: 'Sign',
            dealType: 'Listing',
            saleTypeId: 31,
            listingPrice: 265000,
            salePrice: 244900,
            isOfficeLead: false,
            coBrokerCompany: 'cd',
            property: {
              streetNumber: '1203',
              streetAddress: 'Morning Dove Trl',
              unit: '1245',
              city: 'Copperas Cove',
              county: 'Pottawatomie County',
              state: 'TX',
              zip: '76522',
              yearBuilt: 1993,
            },
            commission: {
              listingCommissionPercent: 6,
              saleCommissionPercent: 6,
              otherDeductions: 0,
              personalDeal: false,
              commissionBreakdownDetails: '',
              officeGrossCommissionOnSale: 14694,
              listingCommissionAmount: null,
              saleCommissionAmount: null,
              transactionCoordinatorFee: 0,
            },
            commissionReferral: {
              amount: 1,
              percent: null,
            },
            earnestMoneyDeposit: {
              depositAmount: 0,
              additionalDepositAmount: null,
            },
            sellers: [
              {
                firstName: 'Sally5',
                lastName: 'Seller1',
                phoneNumber: '(151) 515-1515',
                email: '',
                company: null,
                isTrustCompanyOrOtherEntity: false,
              },
            ],
            buyers: [
              {
                firstName: 'MRs',
                lastName: 'S',
                phoneNumber: '',
                email: '',
                company: null,
                isTrustCompanyOrOtherEntity: false,
              },
            ],
            titleContact: {
              firstName: 'ree',
              lastName: 'eer',
              phoneNumber: '112-234-5533',
              email: 'Re@yopmail.com',
              company: 'C',
            },
            escrowContact: {
              firstName: 'Susan ',
              lastName: 'Burnett ',
              phoneNumber: '6508013532',
              email: 'susan.burnett@ltic.com',
              company: 'Lawyers Title ',
            },
            otherSideAgentContact: {
              firstName: 'ds',
              lastName: 'sd',
              phoneNumber: '243-234-2342',
              email: '',
              company: 'cd',
            },
            commissionSplits: [
              {
                agentGuid: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
                amount: null,
                percentage: null,
              },
            ],
            commercialLease: {
              commencementDate: '2025-01-01T00:00:00',
              endingDate: '2030-01-01T00:00:00',
              renewalOption: '5 years',
              purchaseOption: 'None',
              sizeType: 'Square Feet',
              size: 5000,
            },
          };
          setFormData({ ...predefinedData, ...parsed });
        } catch (error) {
          console.error('Error parsing saved data:', error);
          // If parsing fails, use predefined data
          const predefinedData = {
            agentId: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
            agentName: 'John Doe',
            agentEmail: 'john.doe@example.com',
            mlsNumber: '564815',
            portalEmail: 'test@example.com',
            statusId: 59,
            status: 'Pending',
            officeGuid: '31801959-affa-4725-8b37-72aeb60f46f3',
            checklistType: 'Referral',
            escrowNumber: '',
            escrowClosingDate: '2025-07-01T00:00:00',
            actualClosingDate: '',
            contractAcceptanceDate: '2025-01-13T00:00:00',
            listingDate: '2025-01-15T00:00:00',
            expirationDate: '2025-12-31T00:00:00',
            source: 'Sign',
            dealType: 'Listing',
            saleTypeId: 31,
            listingPrice: 265000,
            salePrice: 244900,
            isOfficeLead: false,
            coBrokerCompany: 'cd',
            property: {
              streetNumber: '1203',
              streetAddress: 'Morning Dove Trl',
              unit: '1245',
              city: 'Copperas Cove',
              county: 'Pottawatomie County',
              state: 'TX',
              zip: '76522',
              yearBuilt: 1993,
            },
            commission: {
              listingCommissionPercent: 6,
              saleCommissionPercent: 6,
              otherDeductions: 0,
              personalDeal: false,
              commissionBreakdownDetails: '',
              officeGrossCommissionOnSale: 14694,
              listingCommissionAmount: null,
              saleCommissionAmount: null,
              transactionCoordinatorFee: 0,
            },
            commissionReferral: {
              amount: 1,
              percent: null,
            },
            earnestMoneyDeposit: {
              depositAmount: 0,
              additionalDepositAmount: null,
            },
            sellers: [
              {
                firstName: 'Sally5',
                lastName: 'Seller1',
                phoneNumber: '(151) 515-1515',
                email: '',
                company: null,
                isTrustCompanyOrOtherEntity: false,
              },
            ],
            buyers: [
              {
                firstName: 'MRs',
                lastName: 'S',
                phoneNumber: '',
                email: '',
                company: null,
                isTrustCompanyOrOtherEntity: false,
              },
            ],
            titleContact: {
              firstName: 'ree',
              lastName: 'eer',
              phoneNumber: '112-234-5533',
              email: 'Re@yopmail.com',
              company: 'C',
            },
            escrowContact: {
              firstName: 'Susan ',
              lastName: 'Burnett ',
              phoneNumber: '6508013532',
              email: 'susan.burnett@ltic.com',
              company: 'Lawyers Title ',
            },
            otherSideAgentContact: {
              firstName: 'ds',
              lastName: 'sd',
              phoneNumber: '243-234-2342',
              email: '',
              company: 'cd',
            },
            commissionSplits: [
              {
                agentGuid: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
                amount: null,
                percentage: null,
              },
            ],
            commercialLease: {
              commencementDate: '2025-01-01T00:00:00',
              endingDate: '2030-01-01T00:00:00',
              renewalOption: '5 years',
              purchaseOption: 'None',
              sizeType: 'Square Feet',
              size: 5000,
            },
          };
          setFormData(predefinedData);
        }
      } else {
        // If no saved data, use predefined data
        const predefinedData = {
          agentId: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
          agentName: 'John Doe',
          agentEmail: 'john.doe@example.com',
          mlsNumber: '564815',
          portalEmail: 'test@example.com',
          statusId: 59,
          status: 'Pending',
          officeGuid: '31801959-affa-4725-8b37-72aeb60f46f3',
          checklistType: 'Referral',
          escrowNumber: '',
          escrowClosingDate: '2025-07-01T00:00:00',
          actualClosingDate: '',
          contractAcceptanceDate: '2025-01-13T00:00:00',
          listingDate: '2025-01-15T00:00:00',
          expirationDate: '2025-12-31T00:00:00',
          source: 'Sign',
          dealType: 'Listing',
          saleTypeId: 31,
          listingPrice: 265000,
          salePrice: 244900,
          isOfficeLead: false,
          coBrokerCompany: 'cd',
          property: {
            streetNumber: '1203',
            streetAddress: 'Morning Dove Trl',
            unit: '1245',
            city: 'Copperas Cove',
            county: 'Pottawatomie County',
            state: 'TX',
            zip: '76522',
            yearBuilt: 1993,
          },
          commission: {
            listingCommissionPercent: 6,
            saleCommissionPercent: 6,
            otherDeductions: 0,
            personalDeal: false,
            commissionBreakdownDetails: '',
            officeGrossCommissionOnSale: 14694,
            listingCommissionAmount: null,
            saleCommissionAmount: null,
            transactionCoordinatorFee: 0,
          },
          commissionReferral: {
            amount: 1,
            percent: null,
          },
          earnestMoneyDeposit: {
            depositAmount: 0,
            additionalDepositAmount: null,
          },
          sellers: [
            {
              firstName: 'Sally5',
              lastName: 'Seller1',
              phoneNumber: '(151) 515-1515',
              email: '',
              company: null,
              isTrustCompanyOrOtherEntity: false,
            },
          ],
          buyers: [
            {
              firstName: 'MRs',
              lastName: 'S',
              phoneNumber: '',
              email: '',
              company: null,
              isTrustCompanyOrOtherEntity: false,
            },
          ],
          titleContact: {
            firstName: 'ree',
            lastName: 'eer',
            phoneNumber: '112-234-5533',
            email: 'Re@yopmail.com',
            company: 'C',
          },
          escrowContact: {
            firstName: 'Susan ',
            lastName: 'Burnett ',
            phoneNumber: '6508013532',
            email: 'susan.burnett@ltic.com',
            company: 'Lawyers Title ',
          },
          otherSideAgentContact: {
            firstName: 'ds',
            lastName: 'sd',
            phoneNumber: '243-234-2342',
            email: '',
            company: 'cd',
          },
          commissionSplits: [
            {
              agentGuid: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
              amount: null,
              percentage: null,
            },
          ],
          commercialLease: {
            commencementDate: '2025-01-01T00:00:00',
            endingDate: '2030-01-01T00:00:00',
            renewalOption: '5 years',
            purchaseOption: 'None',
            sizeType: 'Square Feet',
            size: 5000,
          },
        };
        setFormData(predefinedData);
      }
    };

    // Load data initially
    loadData();
    //added new data for escrow contact

    // Listen for storage events to update when data changes in other components
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'skyslope-form-data') {
        loadData();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also listen for custom events (for same-tab updates)
    const handleCustomStorageChange = () => {
      loadData();
    };

    window.addEventListener('skyslope-data-updated', handleCustomStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('skyslope-data-updated', handleCustomStorageChange);
    };
  }, []);

  const displayValue = (value: any, type?: string) => {
    if (value === undefined || value === null || value === '') return 'N/A';

    switch (type) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
        }).format(value);
      case 'percentage':
        return `${value}%`;
      default:
        return String(value);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US');
    } catch {
      return dateString;
    }
  };

  const formatNames = (people: Array<{ firstName: string; lastName: string }>) => {
    if (!people || people.length === 0) return 'N/A';
    return people.map((person) => `${person.firstName} ${person.lastName}`).join(', ');
  };

  if (!formData) {
    return (
      <Box sx={{ p: 2, height: '100%', overflow: 'auto', color: 'white', backgroundColor: 'primary' }}>
        <Box
          sx={{
            backgroundColor: '#082a61',
            mt: 2,
            mb: 1,
            ml: 1,
            p: 2,
            borderRadius: 2,
            color: 'white',
            position: 'relative',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
            Transaction Details
          </Typography>
          <Typography variant="body2">No data available. Please use the SkySlope form to create transaction data.</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ px: 2, height: '100%', overflow: 'auto', py: 2 }}>
      <Box
        sx={{
          backgroundColor: 'var(--primary-dark)',
          mb: 3,
          p: 3,
          borderRadius: 3,
          color: 'white',
          position: 'relative',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
            pb: 2,
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <Typography
            variant="h5"
            sx={{
              fontWeight: 'bold',
              color: 'white',
              letterSpacing: '0.5px',
            }}
          >
            Transaction Details
          </Typography>
          <Tooltip title="Edit JSON">
            <IconButton
              onClick={() => setOpenJsonEditor(true)}
              sx={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                },
              }}
            >
              <Code sx={{ color: 'white' }} />
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ display: 'grid', gap: 2 }}>
          {/* Basic Information */}
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Sellers:</strong> {formatNames(formData.sellers)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Buyers:</strong> {formatNames(formData.buyers)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Agent ID:</strong> {displayValue(formData.agentId)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Agent Name:</strong> {displayValue(formData.agentName)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Agent Email:</strong> {displayValue(formData.agentEmail)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>MLS Number:</strong> {displayValue(formData.mlsNumber)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Status:</strong> {displayValue(formData.status)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Deal Type:</strong> {displayValue(formData.dealType)}
            </Typography>
            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
              <strong style={{ opacity: 1 }}>Source:</strong> {displayValue(formData.source)}
            </Typography>
          </Box>

          {/* Section Divider */}
          <Box
            sx={{
              height: '1px',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              my: 2,
            }}
          />

          {/* Transaction Parties Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Transaction Parties
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Checklist Type:</strong> {displayValue(formData.checklistType)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Listing Price:</strong> {displayValue(formData.listingPrice, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Sale Price:</strong> {displayValue(formData.salePrice, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Co-Broker Company:</strong> {displayValue(formData.coBrokerCompany)}
              </Typography>
            </Box>
          </Box>

          {/* Property Information Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Property Information
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Address:</strong> {displayValue(formData.property.streetNumber)} {displayValue(formData.property.streetAddress)} {displayValue(formData.property.unit)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>City:</strong> {displayValue(formData.property.city)}, {displayValue(formData.property.state)} {displayValue(formData.property.zip)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>County:</strong> {displayValue(formData.property.county)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Year Built:</strong> {displayValue(formData.property.yearBuilt)}
              </Typography>
            </Box>
          </Box>

          {/* Important Dates Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Important Dates
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Contract Acceptance Date:</strong> {formatDate(formData.contractAcceptanceDate)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Escrow Closing Date:</strong> {formatDate(formData.escrowClosingDate)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Actual Closing Date:</strong> {formatDate(formData.actualClosingDate)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Listing Date:</strong> {formatDate(formData.listingDate)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Expiration Date (ValidateExpirationDate):</strong> {formatDate(formData.expirationDate)}
              </Typography>
            </Box>
          </Box>

          {/* Commission Information Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Commission Information
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Listing Commission:</strong> {displayValue(formData.commission.listingCommissionPercent, 'percentage')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Sale Commission:</strong> {displayValue(formData.commission.saleCommissionPercent, 'percentage')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Office Gross Commission:</strong> {displayValue(formData.commission.officeGrossCommissionOnSale, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Other Deductions:</strong> {displayValue(formData.commission.otherDeductions, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Listing Commission Amount:</strong> {displayValue(formData.commission.listingCommissionAmount, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Sale Commission Amount:</strong> {displayValue(formData.commission.saleCommissionAmount, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Transaction Coordinator Fee:</strong> {displayValue(formData.commission.transactionCoordinatorFee, 'currency')}
              </Typography>
            </Box>
          </Box>

          {/* Commission Referral Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Commission Referral
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Amount:</strong> {displayValue(formData.commissionReferral.amount, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Percent:</strong> {displayValue(formData.commissionReferral.percent, 'percentage')}
              </Typography>
            </Box>
          </Box>

          {/* Earnest Money Deposit Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Earnest Money Deposit
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Deposit Amount:</strong> {displayValue(formData.earnestMoneyDeposit.depositAmount, 'currency')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Additional Deposit Amount:</strong> {displayValue(formData.earnestMoneyDeposit.additionalDepositAmount, 'currency')}
              </Typography>
            </Box>
          </Box>

          {/* Contacts Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Contacts
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Title Contact:</strong> {displayValue(formData.titleContact.firstName)} {displayValue(formData.titleContact.lastName)} - {displayValue(formData.titleContact.company)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Escrow Contact:</strong> {displayValue(formData.escrowContact.firstName)} {displayValue(formData.escrowContact.lastName)} - {displayValue(formData.escrowContact.company)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Other Side Agent:</strong> {displayValue(formData.otherSideAgentContact.firstName)} {displayValue(formData.otherSideAgentContact.lastName)} - {displayValue(formData.otherSideAgentContact.company)}
              </Typography>
            </Box>
          </Box>

          {/* Commission Splits Section */}
          {formData.commissionSplits && formData.commissionSplits.length > 0 && (
            <Box>
              <Typography
                variant="h6"
                sx={{
                  mb: 2,
                  fontWeight: 'bold',
                  color: 'white',
                  fontSize: '1.1rem',
                }}
              >
                Commission Splits
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
                {formData.commissionSplits.map((split, index) => (
                  <Typography key={index} variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                    <strong style={{ opacity: 1 }}>Split {index + 1}:</strong> {displayValue(split.amount, 'currency')} {split.percentage ? `(${displayValue(split.percentage, 'percentage')})` : ''}
                  </Typography>
                ))}
              </Box>
            </Box>
          )}

          {/* Commercial Lease Information Section */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                mb: 2,
                fontWeight: 'bold',
                color: 'white',
                fontSize: '1.1rem',
              }}
            >
              Commercial Lease Information
            </Typography>
            <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Commencement Date (ValidateTermStartDate):</strong> {formatDate(formData.commercialLease.commencementDate)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Ending Date (ValidateTermEndDate):</strong> {formatDate(formData.commercialLease.endingDate)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Renewal Option:</strong> {displayValue(formData.commercialLease.renewalOption)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Purchase Option:</strong> {displayValue(formData.commercialLease.purchaseOption)}
              </Typography>
              <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                <strong style={{ opacity: 1 }}>Size:</strong> {displayValue(formData.commercialLease.size)} {displayValue(formData.commercialLease.sizeType)}
              </Typography>
            </Box>
          </Box>

          {/* Extracted Fields Section */}
          {documentMetadata && documentMetadata.metadata && documentMetadata.metadata.length > 0 && (
            <Box>
              <Typography
                variant="h6"
                sx={{
                  mb: 2,
                  fontWeight: 'bold',
                  color: 'white',
                  fontSize: '1.1rem',
                }}
              >
                DEAL DESK FIELDS
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.5, ml: 1 }}>
                {documentMetadata.metadata.map((page, pageIndex) => {
                  // Collect all fields from validationFields, requiredFields, and extractedFields
                  const allFields = [...(page.validationFields || []), ...(page.requiredFields || []), ...(page.extractedFields || [])];

                  // Filter only fields where isTRXField is true
                  const trxFields = allFields.filter((field) => field.isTRXField);

                  return trxFields.length > 0 ? (
                    <Box key={pageIndex}>
                      {trxFields.map((field, fieldIndex) => {
                        // If value is empty, try to show validation result or expected value
                        let displayText = field.value;
                        if (!field.value || field.value === '') {
                          if (field.validationResult && field.validationResult.includes('expected:')) {
                            // Extract expected value from validation result
                            const expectedMatch = field.validationResult.match(/expected:'([^']+)'/);
                            displayText = expectedMatch ? expectedMatch[1] : field.validationResult;
                          } else {
                            displayText = field.validationResult || 'N/A';
                          }
                        }

                        return (
                          <Box key={fieldIndex} sx={{ mb: 1 }}>
                            <Typography variant="body1" sx={{ color: 'white', opacity: 0.9 }}>
                              <strong style={{ opacity: 1 }}>{field.fieldName}:</strong> {displayText}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Box>
                  ) : null;
                })}
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Extracted JSON Section */}

      <JsonEditorDialog open={openJsonEditor} onClose={() => setOpenJsonEditor(false)} initialData={formData} title="SkySlope JSON Editor" />
    </Box>
  );
};

export default SkySlopeTransactionDisplay;
