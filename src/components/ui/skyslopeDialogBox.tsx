import { useState, useEffect } from 'react';
import { Close, Add, Remove, Sync, Save, Code } from '@mui/icons-material';
import { useSnackbar } from '../ui/SnackbarProvider';
import { Tooltip } from '@mui/material';
import JsonEditorDialog from './JsonEditorDialog';

// TypeScript interfaces
interface Person {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  company: string | null;
  isTrustCompanyOrOtherEntity: boolean;
}

interface CommissionSplit {
  agentGuid: string;
  amount: number | null;
  percentage: number | null;
}

interface Property {
  streetNumber: string;
  streetAddress: string;
  unit: string;
  city: string;
  county: string;
  state: string;
  zip: string;
  yearBuilt: number;
}

interface Commission {
  listingCommissionPercent: number;
  saleCommissionPercent: number;
  otherDeductions: number;
  personalDeal: boolean;
  commissionBreakdownDetails: string;
  officeGrossCommissionOnSale: number;
  listingCommissionAmount: number | null;
  saleCommissionAmount: number | null;
  transactionCoordinatorFee: number;
}

interface CommissionReferral {
  amount: number;
  percent: number | null;
}

interface EarnestMoneyDeposit {
  depositAmount: number;
  additionalDepositAmount: number | null;
}

interface Contact {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  company: string;
}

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
  property: Property;
  commission: Commission;
  commissionReferral: CommissionReferral;
  earnestMoneyDeposit: EarnestMoneyDeposit;
  sellers: Person[];
  buyers: Person[];
  titleContact: Contact;
  escrowContact: Contact;
  otherSideAgentContact: Contact;
  commissionSplits: CommissionSplit[];
  commercialLease: CommercialLease;
}

interface SkyFormDialogProps {
  onClose: () => void;
}

// Predefined TransactionalData structure for fallback
const predefinedFormData: FormData = {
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
  listingDate: '2024-12-01T00:00:00',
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

const SkyFormDialog = ({ onClose }: SkyFormDialogProps) => {
  const [formData, setFormData] = useState<FormData>(predefinedFormData);
  const [jsonEditorOpen, setJsonEditorOpen] = useState(false);
  const { showSnackbar } = useSnackbar();

  // Load data from localStorage on component mount
  useEffect(() => {
    const savedData = localStorage.getItem('skyslope-form-data');
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        // Merge parsed data with predefined data to ensure all fields are present
        const mergedData = { ...predefinedFormData, ...parsed };
        setFormData(mergedData);
      } catch (error) {
        console.error('Error parsing saved data:', error);
        // If parsing fails, use predefined data
        setFormData(predefinedFormData);
        localStorage.setItem('skyslope-form-data', JSON.stringify(predefinedFormData));
      }
    } else {
      // If no saved data, use predefined data and save it
      setFormData(predefinedFormData);
      localStorage.setItem('skyslope-form-data', JSON.stringify(predefinedFormData));
    }
  }, []);

  // Listen for JSON editor updates
  useEffect(() => {
    const handleJsonEditorUpdate = () => {
      const savedData = localStorage.getItem('skyslope-form-data');
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          // Merge parsed data with predefined data to ensure all fields are present
          const mergedData = { ...predefinedFormData, ...parsed };
          setFormData(mergedData);
        } catch (error) {
          console.error('Error parsing updated data:', error);
        }
      }
    };

    // Listen for custom event from JSON editor
    window.addEventListener('skyslope-data-updated', handleJsonEditorUpdate);

    return () => {
      window.removeEventListener('skyslope-data-updated', handleJsonEditorUpdate);
    };
  }, []);

  const handleInputChange = (path: string, value: any) => {
    setFormData((prev) => {
      const newData = { ...prev } as any;
      const keys = path.split('.');
      let current: any = newData;

      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]] = value;
      return newData as FormData;
    });
  };

  const handleArrayAdd = (arrayPath: string, template: any) => {
    setFormData((prev) => {
      const newData = { ...prev } as any;
      const keys = arrayPath.split('.');
      let current: any = newData;

      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }

      // Add new entry with empty fields
      current[keys[keys.length - 1]] = [...current[keys[keys.length - 1]], { ...template }];
      return newData as FormData;
    });
  };

  const handleArrayRemove = (arrayPath: string, index: number) => {
    setFormData((prev) => {
      const newData = { ...prev } as any;
      const keys = arrayPath.split('.');
      let current: any = newData;

      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }

      // Always remove the item, regardless of how many there are
      current[keys[keys.length - 1]] = current[keys[keys.length - 1]].filter((_: any, i: number) => i !== index);
      return newData as FormData;
    });
  };

  const handleArrayItemChange = (arrayPath: string, index: number, field: string, value: any) => {
    setFormData((prev) => {
      const newData = { ...prev } as any;
      const keys = arrayPath.split('.');
      let current: any = newData;

      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]][index][field] = value;
      return newData as FormData;
    });
  };

  const handleReset = () => {
    const savedData = localStorage.getItem('skyslope-form-data');
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        // Merge parsed data with predefined data to ensure all fields are present
        const mergedData = { ...predefinedFormData, ...parsed };
        setFormData(mergedData);
      } catch (error) {
        console.error('Error parsing saved data:', error);
        setFormData(predefinedFormData);
      }
    }
  };

  const handleSave = () => {
    localStorage.setItem('skyslope-form-data', JSON.stringify(formData));
    showSnackbar('Data saved successfully');

    // Dispatch custom event to notify other components about the data update
    window.dispatchEvent(new CustomEvent('skyslope-data-updated'));

    onClose();
  };

  const renderPersonForm = (person: Person | CommissionSplit, index: number, arrayPath: string, canRemove = true) => (
    <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">
          {arrayPath === 'sellers' ? 'Seller' : arrayPath === 'buyers' ? 'Buyer' : arrayPath === 'commissionSplits' ? 'Commission Split' : 'Contact'} {index + 1}
        </h3>
        {canRemove && (
          <button onClick={() => handleArrayRemove(arrayPath, index)} className="text-red-500 hover:text-red-700 p-1 rounded">
            <Remove />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {arrayPath === 'commissionSplits' ? (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Agent GUID</label>
              <input type="text" value={(person as CommissionSplit).agentGuid || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'agentGuid', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
              <input type="number" value={(person as CommissionSplit).amount || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'amount', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Percentage</label>
              <input type="number" value={(person as CommissionSplit).percentage || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'percentage', parseFloat(e.target.value) || null)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" value={(person as Person).firstName || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'firstName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" value={(person as Person).lastName || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'lastName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input type="tel" value={(person as Person).phoneNumber || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'phoneNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={(person as Person).email || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'email', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
              <input type="text" value={(person as Person).company || ''} onChange={(e) => handleArrayItemChange(arrayPath, index, 'company', e.target.value || null)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            {(arrayPath === 'sellers' || arrayPath === 'buyers') && (
              <div className="flex items-center">
                <input type="checkbox" id={`trust-${arrayPath}-${index}`} checked={(person as Person).isTrustCompanyOrOtherEntity || false} onChange={(e) => handleArrayItemChange(arrayPath, index, 'isTrustCompanyOrOtherEntity', e.target.checked)} className="mr-2" />
                <label htmlFor={`trust-${arrayPath}-${index}`} className="text-sm text-gray-700">
                  Trust Company or Entity
                </label>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full overflow-hidden flex flex-col bg-white">
      {/* Header */}
      <div className="flex justify-between items-center p-6 border-b border-gray-200">
        <h2 className="text-2xl font-bold text-gray-800">SkySlope Transaction Form</h2>
        <div>
          <Tooltip title="Reset Form">
            <button onClick={handleReset} className="text-gray-500 hover:text-gray-700 p-2">
              <Sync />
            </button>
          </Tooltip>
          <Tooltip title="Save Form">
            <button onClick={handleSave} className="text-gray-500 hover:text-gray-700 p-2">
              <Save />
            </button>
          </Tooltip>
          <Tooltip title="JSON Editor">
            <button onClick={() => setJsonEditorOpen(true)} className="text-gray-500 hover:text-gray-700 p-2">
              <Code />
            </button>
          </Tooltip>
          <Tooltip title="Close Form">
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 p-2">
              <Close color="warning" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Sellers Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-gray-800">Sellers</h3>
            <button
              onClick={() =>
                handleArrayAdd('sellers', {
                  firstName: '',
                  lastName: '',
                  phoneNumber: '',
                  email: '',
                  company: null,
                  isTrustCompanyOrOtherEntity: false,
                })
              }
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
            >
              <Add />
              Add Seller
            </button>
          </div>
          {formData.sellers.map((seller, index) => renderPersonForm(seller, index, 'sellers', true))}
        </div>

        {/* Buyers Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-gray-800">Buyers</h3>
            <button
              onClick={() =>
                handleArrayAdd('buyers', {
                  firstName: '',
                  lastName: '',
                  phoneNumber: '',
                  email: '',
                  company: null,
                  isTrustCompanyOrOtherEntity: false,
                })
              }
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
            >
              <Add />
              Add Buyer
            </button>
          </div>
          {formData.buyers.map((buyer, index) => renderPersonForm(buyer, index, 'buyers', true))}
        </div>

        {/* Property Information */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Property Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Street Number</label>
              <input type="text" value={formData.property.streetNumber} onChange={(e) => handleInputChange('property.streetNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
              <input type="text" value={formData.property.streetAddress} onChange={(e) => handleInputChange('property.streetAddress', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <input type="text" value={formData.property.unit} onChange={(e) => handleInputChange('property.unit', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <input type="text" value={formData.property.city} onChange={(e) => handleInputChange('property.city', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">County</label>
              <input type="text" value={formData.property.county} onChange={(e) => handleInputChange('property.county', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
              <input type="text" value={formData.property.state} onChange={(e) => handleInputChange('property.state', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
              <input type="text" value={formData.property.zip} onChange={(e) => handleInputChange('property.zip', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year Built</label>
              <input type="number" value={formData.property.yearBuilt} onChange={(e) => handleInputChange('property.yearBuilt', parseInt(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Agent ID</label>
              <input type="text" value={formData.agentId} onChange={(e) => handleInputChange('agentId', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Agent Name</label>
              <input type="text" value={formData.agentName} onChange={(e) => handleInputChange('agentName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Agent Email</label>
              <input type="email" value={formData.agentEmail} onChange={(e) => handleInputChange('agentEmail', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">MLS Number</label>
              <input type="text" value={formData.mlsNumber} onChange={(e) => handleInputChange('mlsNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Portal Email</label>
              <input type="email" value={formData.portalEmail} onChange={(e) => handleInputChange('portalEmail', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Checklist Type</label>
              <input type="text" value={formData.checklistType} onChange={(e) => handleInputChange('checklistType', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <input type="text" value={formData.status} onChange={(e) => handleInputChange('status', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deal Type</label>
              <input type="text" value={formData.dealType} onChange={(e) => handleInputChange('dealType', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
              <input type="text" value={formData.source} onChange={(e) => handleInputChange('source', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Listing Price</label>
              <input type="number" value={formData.listingPrice} onChange={(e) => handleInputChange('listingPrice', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status ID</label>
              <input type="number" value={formData.statusId} onChange={(e) => handleInputChange('statusId', parseInt(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Office GUID</label>
              <input type="text" value={formData.officeGuid} onChange={(e) => handleInputChange('officeGuid', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Escrow Number</label>
              <input type="text" value={formData.escrowNumber} onChange={(e) => handleInputChange('escrowNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Escrow Closing Date</label>
              <input type="text" value={formData.escrowClosingDate} onChange={(e) => handleInputChange('escrowClosingDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Actual Closing Date</label>
              <input type="text" value={formData.actualClosingDate} onChange={(e) => handleInputChange('actualClosingDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contract Acceptance Date</label>
              <input type="text" value={formData.contractAcceptanceDate} onChange={(e) => handleInputChange('contractAcceptanceDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Listing Date </label>
              <input type="text" value={formData.listingDate} onChange={(e) => handleInputChange('listingDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expiration Date (ValidateExpirationDate)</label>
              <input type="text" value={formData.expirationDate} onChange={(e) => handleInputChange('expirationDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Type ID</label>
              <input type="number" value={formData.saleTypeId} onChange={(e) => handleInputChange('saleTypeId', parseInt(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Price</label>
              <input type="number" value={formData.salePrice} onChange={(e) => handleInputChange('salePrice', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Co-Broker Company</label>
              <input type="text" value={formData.coBrokerCompany} onChange={(e) => handleInputChange('coBrokerCompany', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex items-center">
              <input type="checkbox" id="isOfficeLead" checked={formData.isOfficeLead} onChange={(e) => handleInputChange('isOfficeLead', e.target.checked)} className="mr-2" />
              <label htmlFor="isOfficeLead" className="text-sm text-gray-700">
                Is Office Lead
              </label>
            </div>
          </div>
        </div>

        {/* Commission Information */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Commission Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Listing Commission %</label>
              <input type="number" step="0.01" value={formData.commission.listingCommissionPercent} onChange={(e) => handleInputChange('commission.listingCommissionPercent', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Commission %</label>
              <input type="number" step="0.01" value={formData.commission.saleCommissionPercent} onChange={(e) => handleInputChange('commission.saleCommissionPercent', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Other Deductions</label>
              <input type="number" step="0.01" value={formData.commission.otherDeductions} onChange={(e) => handleInputChange('commission.otherDeductions', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Office Gross Commission</label>
              <input type="number" step="0.01" value={formData.commission.officeGrossCommissionOnSale} onChange={(e) => handleInputChange('commission.officeGrossCommissionOnSale', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Listing Commission Amount</label>
              <input type="number" step="0.01" value={formData.commission.listingCommissionAmount || ''} onChange={(e) => handleInputChange('commission.listingCommissionAmount', e.target.value ? parseFloat(e.target.value) : null)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Commission Amount</label>
              <input type="number" step="0.01" value={formData.commission.saleCommissionAmount || ''} onChange={(e) => handleInputChange('commission.saleCommissionAmount', e.target.value ? parseFloat(e.target.value) : null)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Coordinator Fee</label>
              <input type="number" step="0.01" value={formData.commission.transactionCoordinatorFee} onChange={(e) => handleInputChange('commission.transactionCoordinatorFee', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Commission Breakdown Details</label>
              <textarea value={formData.commission.commissionBreakdownDetails} onChange={(e) => handleInputChange('commission.commissionBreakdownDetails', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" rows={3} />
            </div>
            <div className="flex items-center">
              <input type="checkbox" id="personalDeal" checked={formData.commission.personalDeal} onChange={(e) => handleInputChange('commission.personalDeal', e.target.checked)} className="mr-2" />
              <label htmlFor="personalDeal" className="text-sm text-gray-700">
                Personal Deal
              </label>
            </div>
          </div>
        </div>

        {/* Commission Referral Section */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Commission Referral</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
              <input type="number" step="0.01" value={formData.commissionReferral.amount} onChange={(e) => handleInputChange('commissionReferral.amount', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Percent</label>
              <input type="number" step="0.01" value={formData.commissionReferral.percent || ''} onChange={(e) => handleInputChange('commissionReferral.percent', e.target.value ? parseFloat(e.target.value) : null)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        {/* Earnest Money Deposit Section */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Earnest Money Deposit</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deposit Amount</label>
              <input type="number" step="0.01" value={formData.earnestMoneyDeposit.depositAmount} onChange={(e) => handleInputChange('earnestMoneyDeposit.depositAmount', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Additional Deposit Amount</label>
              <input type="number" step="0.01" value={formData.earnestMoneyDeposit.additionalDepositAmount || ''} onChange={(e) => handleInputChange('earnestMoneyDeposit.additionalDepositAmount', e.target.value ? parseFloat(e.target.value) : null)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        {/* Commission Splits Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-gray-800">Commission Splits</h3>
            <button
              onClick={() =>
                handleArrayAdd('commissionSplits', {
                  agentGuid: '',
                  amount: 0,
                  percentage: null,
                })
              }
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
            >
              <Add />
              Add Commission Split
            </button>
          </div>
          {formData.commissionSplits.map((split, index) => renderPersonForm(split, index, 'commissionSplits', formData.commissionSplits.length > 1))}
        </div>

        {/* Title Contact */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Title Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" value={formData.titleContact.firstName} onChange={(e) => handleInputChange('titleContact.firstName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" value={formData.titleContact.lastName} onChange={(e) => handleInputChange('titleContact.lastName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input type="tel" value={formData.titleContact.phoneNumber} onChange={(e) => handleInputChange('titleContact.phoneNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={formData.titleContact.email} onChange={(e) => handleInputChange('titleContact.email', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
              <input type="text" value={formData.titleContact.company} onChange={(e) => handleInputChange('titleContact.company', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        {/* Escrow Contact */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Escrow Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" value={formData.escrowContact.firstName} onChange={(e) => handleInputChange('escrowContact.firstName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" value={formData.escrowContact.lastName} onChange={(e) => handleInputChange('escrowContact.lastName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input type="tel" value={formData.escrowContact.phoneNumber} onChange={(e) => handleInputChange('escrowContact.phoneNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={formData.escrowContact.email} onChange={(e) => handleInputChange('escrowContact.email', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
              <input type="text" value={formData.escrowContact.company} onChange={(e) => handleInputChange('escrowContact.company', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        {/* Other Side Agent Contact */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Other Side Agent Contact</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" value={formData.otherSideAgentContact.firstName} onChange={(e) => handleInputChange('otherSideAgentContact.firstName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" value={formData.otherSideAgentContact.lastName} onChange={(e) => handleInputChange('otherSideAgentContact.lastName', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input type="tel" value={formData.otherSideAgentContact.phoneNumber} onChange={(e) => handleInputChange('otherSideAgentContact.phoneNumber', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={formData.otherSideAgentContact.email} onChange={(e) => handleInputChange('otherSideAgentContact.email', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
              <input type="text" value={formData.otherSideAgentContact.company} onChange={(e) => handleInputChange('otherSideAgentContact.company', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        {/* Commercial Lease Information */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Commercial Lease Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1"> Commencement Date (ValidateTermStartDate )</label>
              <input type="text" value={formData.commercialLease.commencementDate} onChange={(e) => handleInputChange('commercialLease.commencementDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ending Date (ValidateTermEndDate)</label>
              <input type="text" value={formData.commercialLease.endingDate} onChange={(e) => handleInputChange('commercialLease.endingDate', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Renewal Option</label>
              <input type="text" value={formData.commercialLease.renewalOption} onChange={(e) => handleInputChange('commercialLease.renewalOption', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Option</label>
              <input type="text" value={formData.commercialLease.purchaseOption} onChange={(e) => handleInputChange('commercialLease.purchaseOption', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Size Type</label>
              <input type="text" value={formData.commercialLease.sizeType} onChange={(e) => handleInputChange('commercialLease.sizeType', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Size</label>
              <input type="number" value={formData.commercialLease.size} onChange={(e) => handleInputChange('commercialLease.size', parseFloat(e.target.value))} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>
      </div>

      {/* JSON Editor Dialog */}
      <JsonEditorDialog
        open={jsonEditorOpen}
        onClose={() => {
          setJsonEditorOpen(false);
          // Refresh form data when JSON editor is closed
          const savedData = localStorage.getItem('skyslope-form-data');
          if (savedData) {
            try {
              const parsed = JSON.parse(savedData);
              // Merge parsed data with predefined data to ensure all fields are present
              const mergedData = { ...predefinedFormData, ...parsed };
              setFormData(mergedData);
            } catch (error) {
              console.error('Error parsing updated data:', error);
            }
          }
        }}
        initialData={formData}
        title="SkySlope JSON Editor"
      />
    </div>
  );
};
export default SkyFormDialog;
