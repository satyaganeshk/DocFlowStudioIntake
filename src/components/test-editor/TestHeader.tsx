import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { addActualSample } from '../../functions/sampleFunctions/addActualSample';
import { getDocumentMetaDataByDocumentUId } from '../../functions/versionFunctions/getDocumentMetaDataByDocumentUId';
import FormDialog from '../ui/FormDialog';
import { FieldConfig } from '../../models/FieldConfig';
import DriveFileRenameOutlineOutlinedIcon from '@mui/icons-material/DriveFileRenameOutlineOutlined';
import AddTaskIcon from '@mui/icons-material/AddTask';
import { Box, Button, Tooltip, Typography, useTheme, useMediaQuery, IconButton, Collapse, Divider, Popper, ClickAwayListener, Backdrop, CircularProgress, Chip, LinearProgress } from '@mui/material';
import { useSnackbar } from '../ui/SnackbarProvider';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import EditIcon from '@mui/icons-material/Edit';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import EscalationIcon from '@mui/icons-material/TrendingUp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { approvePdfDocumentVersion } from '../../functions/versionFunctions/approveDocument';
import ConfirmationDialog from '../ui/ConfirmationDialog';
import { escalatePdfDocumentVersion } from '../../functions/escalationFunctions/escatepdfDocumentVersion';
import { Visibility } from '@mui/icons-material';
import { getPdfDocumentTypeById } from '../../functions/documentFunctions/getAllPdfDocumentTypes';
import DocumentDialogBox from '../ui/AddTitlesDialogBox';
import { UpdateTitles } from '../../models/DocumentTypesModel';
import { updatePdfDocumentTitle } from '../../functions/documentFunctions/updatePdfDocumentTitle';
import DeleteDialog from '../ui/DeleteDailog';
import { copyPdfDocumentVersion } from '../../functions/versionFunctions/copyPdfDocumentVersion';
import { getEscalationByVersionUId } from '../../functions/escalationFunctions/getEscalationByVersionUId';
import { assignEscalationToMe } from '../../functions/escalationFunctions/assignEscalationToMe';
import { resolveEscalation } from '../../functions/escalationFunctions/resolveEscalation';
import EscalationCount from '../ui/EscalationCount';
import { testActualPdfDocumentVersion } from '../../functions/versionFunctions/testActualPdfDocumentVersion';
import { usePermissions } from '../../hooks/usePermissions';

interface TestHeaderProps {
  title: string;
  onEditSkySlope: () => void;
  url: string;
  isSkySlopeOpen?: boolean;
  status: string;
  escalatedOn?: string;
  escalatedBy?: string;
  escalationComment?: string;
  actualSampleTestedOn?: string;
  JiraEscationCardLink?: string;
  JiraApprovalCardLink?: string;
  pdfDocumentUId?: string;
}

const DOC_AI_FAILURE_PREFIX = /^VALIDATION_ENGINE_MODE=docai but Doc AI call failed for documentUId: [^:]*: /;
const stripDocAiFailurePrefix = (message: string): string => message.replace(DOC_AI_FAILURE_PREFIX, '');

const TestHeader = (props: TestHeaderProps) => {
  const { title, onEditSkySlope, isSkySlopeOpen = false, url, status, escalatedOn, escalatedBy, escalationComment, JiraEscationCardLink, JiraApprovalCardLink, pdfDocumentUId } = props;
  const [uploadOpen, setUploadOpen] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const infoAnchorRef = useRef<HTMLButtonElement>(null);
  const [documentId, setDocumentId] = useState('');
  const { hasPermission } = usePermissions();

  const { showSnackbar } = useSnackbar();
  const { versionId, stateUId } = useParams<{ versionId: string; stateUId: string }>();

  const { pages, currentStateUid, setDocumentMetadata } = useTabStore();
  const { userFromApi } = useGlobalStore();

  const [confirmationDialogOpen, setConfirmationDialogOpen] = useState(false);
  const [escalationDialogOpen, setEscalationDialogOpen] = useState(false);
  const [loading1, setLoading1] = useState(false);
  const [progress, setProgress] = useState(0);
  const [updateActualSampleDialogOpen, setUpdateActualSampleDialogOpen] = useState(false);
  const [isValidationComplete, setIsValidationComplete] = useState(false);
  const [isValidationRunning, setIsValidationRunning] = useState(false);
  const [addTitlesDialog, setAddTitlesDialog] = useState(false);
  const [documentTypeData, setDocumentTypeData] = useState<any>(null);
  const [copyLoading, setCopyLoading] = useState(false);
  // Escalation data state - status is initially empty and gets updated from document metadata
  const [escalationData, setEscalationData] = useState<any>(null);
  const [assigningEscalation, setAssigningEscalation] = useState(false);
  const [resolvingEscalation, setResolvingEscalation] = useState(false);
  const [escalatingDocument, setEscalatingDocument] = useState(false);
  // Track escalation status to trigger API re-fetch
  const [trackedEscalationStatus, setTrackedEscalationStatus] = useState<string>('');
  const [isTestLoading, setIsTestLoading] = useState(false);

  // Use refs to store interval IDs for better cleanup
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const apiIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isValidationCompleteRef = useRef(false);
  const [lastTestedOn, setLastTestedOn] = useState('');
  // Add counter to track API calls
  const apiCallCountRef = useRef(0);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('lg'));
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const navigate = useNavigate();

  // Helper function to check if user can override restrictions (admin/dev/prod_role/manager)
  const canOverrideRestrictions = () => {
    if (!userFromApi) return false;
    return hasPermission('overrideRestrictions');
  };

  // Cleanup function
  const cleanupValidation = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (apiIntervalRef.current) {
      clearInterval(apiIntervalRef.current);
      apiIntervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Reset ref flag
    isValidationCompleteRef.current = false;
    // Reset API call counter
    apiCallCountRef.current = 0;
  };

  // Reset validation states
  const resetValidationStates = () => {
    setIsValidationComplete(false);
    setProgress(0);
    setLoading1(false);
    setIsValidationRunning(false);
    // Reset API call counter
    apiCallCountRef.current = 0;
  };

  const getDocumentType = async () => {
    const response = await getPdfDocumentTypeById(documentId);
    const isTransactionDocument = response.isTransactionDocument ?? false;
    sessionStorage.setItem('isTransactionDocument', isTransactionDocument.toString());
    if (response) {
      setDocumentTypeData(response);
    }
  };

  const fetchEscalationData = async () => {
    const currentVersionId = versionId || '';
    const currentStateId = pages[0]?.stateUId || stateUId || currentStateUid || '';

    if (!currentVersionId || !currentStateId) {
      return;
    }

    try {
      const response = await getEscalationByVersionUId(currentVersionId, currentStateId);
      // Response returns an array of escalations
      const escalationsArray = response || [];

      if (Array.isArray(escalationsArray) && escalationsArray.length > 0) {
        const sortedEscalations = [...escalationsArray].sort((a: any, b: any) => {
          const dateA = new Date(a.escalatedOn || 0).getTime();
          const dateB = new Date(b.escalatedOn || 0).getTime();
          return dateB - dateA;
        });

        const latestEscalation = sortedEscalations[0];

        const isLatestActive = latestEscalation.status === 'Escalated' || latestEscalation.status === 'InProgress';

        if (isLatestActive) {
          // Latest escalation is active - use its status for button display
          setEscalationData({
            ...latestEscalation,
            escalationsHistory: sortedEscalations,
          });
          setTrackedEscalationStatus(latestEscalation.status);
        } else {
          setEscalationData({
            ...latestEscalation,
            escalationsHistory: sortedEscalations,
            canCreateNew: true,
          });
          setTrackedEscalationStatus('');
        }
      } else {
        setEscalationData({ status: '', uId: '', canCreateNew: true });
        setTrackedEscalationStatus('');
      }
    } catch (error) {
      console.error('Error fetching escalation data:', error);
      setEscalationData({ status: '', uId: '', canCreateNew: true });
      setTrackedEscalationStatus('');
    }
  };

  // Track last fetched escalation to prevent duplicate calls (e.g., Strict Mode)
  const lastFetchedEscalationKey = useRef<string | null>(null);

  // Handle assign escalation to me
  const handleAssignEscalationToMe = async () => {
    const currentVersionId = versionId || '';
    const currentStateId = pages[0]?.stateUId || stateUId || currentStateUid || '';

    if (!userFromApi || !userFromApi.email) {
      showSnackbar('User information not available', 'error');
      return;
    }

    // Store previous state for rollback on failure
    const previousEscalationData = { ...escalationData };
    const previousTrackedStatus = trackedEscalationStatus;

    setAssigningEscalation(true);
    try {
      // First, call getEscalationByVersionUId to get the latest escalation data
      const escalationResponse = await getEscalationByVersionUId(currentVersionId, currentStateId);

      const escalationsArray = escalationResponse || [];
      let latestEscalatedEscalation: any = null;

      if (Array.isArray(escalationsArray) && escalationsArray.length > 0) {
        const sortedEscalations = [...escalationsArray].sort((a: any, b: any) => {
          const dateA = new Date(a.escalatedOn || 0).getTime();
          const dateB = new Date(b.escalatedOn || 0).getTime();
          return dateB - dateA;
        });

        latestEscalatedEscalation = sortedEscalations.find((esc: any) => esc.status === 'Escalated');
      }

      const escalationUId = latestEscalatedEscalation?.uId;

      if (!escalationUId) {
        showSnackbar('No escalation found to assign', 'error');
        setAssigningEscalation(false);
        return;
      }

      setEscalationData((prev: any) => ({
        ...prev,
        status: 'InProgress',
        assignedOn: new Date().toISOString(),
        canCreateNew: false,
      }));
      setTrackedEscalationStatus('InProgress');

      const response = await assignEscalationToMe(escalationUId, currentStateId);

      if (response && response.success) {
        showSnackbar('Escalation assigned to you successfully', 'success');

        setTimeout(async () => {
          await fetchEscalationData();
        }, 500);
      } else {
        setEscalationData(previousEscalationData);
        setTrackedEscalationStatus(previousTrackedStatus);
        showSnackbar('Failed to assign escalation', 'error');
      }
    } catch (error) {
      console.error('Error assigning escalation:', error);
      setEscalationData(previousEscalationData);
      setTrackedEscalationStatus(previousTrackedStatus);
      showSnackbar('Error assigning escalation. Please try again.', 'error');
    } finally {
      setAssigningEscalation(false);
    }
  };

  // Handle resolve escalation
  const handleResolveEscalation = async () => {
    const currentVersionId = versionId || '';
    const currentStateId = pages[0]?.stateUId || stateUId || currentStateUid || '';

    const escalationUId = escalationData?.uId || escalationData?.data?.uId;

    if (!escalationUId) {
      showSnackbar('Escalation data not available', 'error');
      return;
    }

    const previousEscalationData = { ...escalationData };
    const previousTrackedStatus = trackedEscalationStatus;

    setResolvingEscalation(true);
    try {
      const docResponse = await getDocumentMetaDataByDocumentUId(currentVersionId, currentStateId);
      const documentStatus = docResponse?.status;

      if (documentStatus === 'Escalated') {
        showSnackbar('Please run the Test Validation first before resolving the escalation', 'error');
        setResolvingEscalation(false);
        return;
      }

      setEscalationData((prev: any) => ({
        ...prev,
        status: 'Resolved',
        resolvedBy: userFromApi?.email || '',
        resolvedOn: new Date().toISOString(),
        canCreateNew: true,
      }));
      setTrackedEscalationStatus('Resolved');

      const response = await resolveEscalation(escalationUId, currentStateId);

      if (response && response.success) {
        showSnackbar('Escalation resolved successfully', 'success');

        setTimeout(async () => {
          await fetchEscalationData();
        }, 500);
      } else {
        setEscalationData(previousEscalationData);
        setTrackedEscalationStatus(previousTrackedStatus);
        showSnackbar('Failed to resolve escalation', 'error');
      }
    } catch (error) {
      console.error('Error resolving escalation:', error);
      setEscalationData(previousEscalationData);
      setTrackedEscalationStatus(previousTrackedStatus);
      showSnackbar('Error resolving escalation. Please try again.', 'error');
    } finally {
      setResolvingEscalation(false);
    }
  };

  useEffect(() => {
    return () => {
      cleanupValidation();
    };
  }, []);

  // Sync ref with state
  useEffect(() => {
    isValidationCompleteRef.current = isValidationComplete;
  }, [isValidationComplete]);

  // Update lastTestedOn when actualSampleTestedOn prop changes
  useEffect(() => {
    const testedOn = props.actualSampleTestedOn || '';
    setLastTestedOn(testedOn);
  }, [props.actualSampleTestedOn]);

  // Call getDocumentType when documentId changes
  useEffect(() => {
    if (documentId || pdfDocumentUId) {
      getDocumentType();
    }
  }, [documentId, pdfDocumentUId]);

  // Watch for changes in pages state and set documentId when pages are populated
  useEffect(() => {
    if (Array.isArray(pages) && pages.length > 0 && pages[0]?.pdfDocumentTypeUid) {
      const newDocumentId = pages[0].pdfDocumentTypeUid;
      setDocumentId(newDocumentId);
    }
  }, [pages]);

  // Fetch escalation data when version/state changes (deduped)
  useEffect(() => {
    const stateForEscalation = pages[0]?.stateUId || stateUId || currentStateUid || '';
    if (!versionId || !stateForEscalation) return;

    const key = `${versionId}-${stateForEscalation}`;
    if (lastFetchedEscalationKey.current === key) return;

    lastFetchedEscalationKey.current = key;
    fetchEscalationData();
  }, [versionId, stateUId, currentStateUid, pages]);

  const handleTestValidationRules = async () => {
    if (status === 'Publish-To-Production' || status === 'Inactive') {
      setDeleteDialogOpen(true);
      showSnackbar('Document is published to production or inactive, cannot be validated', 'error');
      return;
    }

    // Validate prerequisites
    if (url === '') {
      showSnackbar('Please upload an actual sample document first', 'error');
      return;
    }

    if (loading1 || isValidationRunning) {
      return;
    }

    // Clean up any existing intervals/timeouts first
    cleanupValidation();

    // Reset all validation states at the start of a new test
    resetValidationStates();
    setIsValidationRunning(true);
    setLoading1(true);

    // Capture the current actualSampleTestedOn value at the start of validation
    setLastTestedOn(props.actualSampleTestedOn || '');

    showSnackbar('Starting validation tests - will take few minutes', 'info');

    try {
      // Get the latest SkySlope transaction data from localStorage
      const savedSkyslopeData = localStorage.getItem('skyslope-form-data');
      let TransactionalData: any = {};
      let assignedToName: string = '';
      if (savedSkyslopeData) {
        try {
          const parsedData = JSON.parse(savedSkyslopeData);

          TransactionalData.saleData = parsedData;
          assignedToName = 'John Doe';
        } catch (parseError) {
          console.error('Error parsing SkySlope data:', parseError);
          showSnackbar('Error parsing SkySlope transaction data', 'error');
          resetValidationStates();
          return;
        }
      } else {
        // If no SkySlope data in localStorage, use the predefined TransactionalData structure
        TransactionalData = {
          saleData: {
            dType: 'sale',
            id: '00037c4e-05ec-4943-a5b1-d15086b9d68f',
            active: true,
            actualClosingDate: '',
            additionalCommissionInformationLog: null,
            agentId: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
            agentGuid: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
            agentName: 'John Doe',
            agentEmail: 'john.doe@example.com',
            archived: true,
            attorneyContact: [],
            buyers: [
              {
                alternatePhone: '',
                city: '',
                company: null,
                email: '',
                fax: '',
                firstName: 'MRs',
                isTrustCompanyOrOtherEntity: false,
                lastName: 'S',
                notes: '',
                phoneNumber: '',
                state: '',
                streetName: '',
                streetNumber: '',
                zip: '',
              },
            ],
            checklist: {
              activities: [],
              typeId: 1378508,
              typeName: 'Referral',
            },
            checklistType: 'Referral',
            coAgentGuids: [],
            coAgentNames: [],
            coBrokerCompany: 'cd',
            commission: {
              commissionBreakdownDetails: '',
              dateOfCheck: null,

              datePostedToLogBook: null,
              listingCommissionAmount: null,
              listingCommissionPercent: 6,
              officeGrossCommissionOnSale: 14694,
              otherDeductions: 0,
              personalDeal: false,
              saleCommissionAmount: null,
              saleCommissionPercent: 6,
              transactionCoordinatorFee: 0,
              transactionCoordinatorName: null,
            },
            commissionBreakdowns: [],
            commissionReferral: {
              amount: 1,
              brokerageName: 'testing',
              contact: {
                email: '',
                firstName: 'may',
                guid: '44613fe7-72ee-4be9-b045-993898cd13ad',
                lastName: 'd',
                phoneNumber: null,
              },
              percent: null,
              type: {
                id: 404,
                name: 'Internal',
              },
            },
            commissionSplits: [
              {
                agentGuid: '9c6eb2c3-1d30-4144-99d5-227e8618865c',
                amount: null,
                percentage: null,
              },
            ],
            contractAcceptanceDate: '2025-01-13T00:00:00',
            listingDate: '2025-01-15T00:00:00',
            expirationDate: '2025-12-31T00:00:00',
            createdBy: 'system',
            createdByGuid: '3837580c-792c-429b-ae2f-588eb404a57d',
            createdByName: 'system',
            createdOn: '2025-01-14T09:19:29.960Z',
            createdOnTs: 1736846369960,
            customFields: null,
            dealType: 'Listing',
            earnestMoneyDeposit: {
              additionalDepositAmount: null,
              additionalDepositDueDate: null,
              dateOfCheck: null,
              datePostedToLogBook: null,
              depositAmount: 0,
              depositDueDate: null,
              isEarnestMoneyHeld: null,
            },
            escrowClosingDate: '2025-07-01T00:00:00',
            escrowContact: {
              firstName: 'Susan ',
              lastName: 'Burnett ',
              phoneNumber: '6508013532',
              email: 'susan.burnett@ltic.com',
              company: 'Lawyers Title ',
            },
            escrowNumber: '',
            homeWarrantyContact: null,
            isOfficeLead: false,
            lenderContact: {
              alternatePhone: '',
              city: '',
              company: '',
              email: '',
              fax: '',
              firstName: '',
              isCashDeal: false,
              lastName: '',
              loanAmount: 0,
              loanType: '',
              loanTypeId: 0,
              notes: '',
              phoneNumber: '',
              state: '',
              streetName: '',
              streetNumber: '',
              zip: '',
            },
            listingGuid: '352e6d90-4223-4341-ab95-53af0b74fbc2',
            listingPrice: 265000,
            miscContact: null,
            mlsNumber: '564815',
            officeGuid: '31801959-affa-4725-8b37-72aeb60f46f3',
            otherSideAgentContact: {
              alternatePhone: '',
              brokerTaxId: '',
              city: '',
              company: 'cd',
              email: '',
              fax: '',
              firstName: 'ds',
              lastName: 'sd',
              notes: '',
              phoneNumber: '243-234-2342',
              state: '',
              streetName: '',
              streetNumber: '',
              zip: '',
            },
            otherSource: null,
            property: {
              city: 'Copperas Cove',
              county: 'Pottawatomie County',
              direction: 'S',
              realPropertySubtypeId: null,
              realPropertyTypeId: null,
              state: 'TX',
              streetAddress: 'Morning Dove Trl',
              streetNumber: '1203',
              unit: '1245',
              yearBuilt: 1993,
              zip: '76522',
            },
            realPropertySubtype: null,
            realPropertyType: null,
            saleGuid: 'ab5abfa4-aa0e-47ac-a1a2-bc1157c59eb6',
            salePrice: 244900,
            saleTypeId: 31,
            sellers: [
              {
                alternatePhone: '',
                city: '',
                company: null,
                email: '',
                fax: '',
                firstName: 'Sally5',
                isTrustCompanyOrOtherEntity: false,
                lastName: 'Seller1',
                notes: '',
                phoneNumber: '(151) 515-1515',
                state: '',
                streetName: '',
                streetNumber: '',
                zip: '',
              },
            ],
            skyslopeUrl: 'https://app.skyslope.com/CreateTransaction.aspx?TransactionID=MTkwMjk1NDc=',
            source: 'Sign',
            stage: {
              id: 4135,
              name: 'Checked',
            },
            status: 'Pending',
            statusId: 59,
            titleContact: {
              alternatePhone: '',
              city: '',
              company: 'C',
              email: 'Re@yopmail.com',
              fax: '',
              firstName: 'ree',
              lastName: 'eer',
              notes: '',
              phoneNumber: '112-234-5533',
              state: '',
              streetName: '',
              streetNumber: '',
              zip: '',
            },
            transactionGuid: 'b9696dad-82d4-4d91-b033-110313d698d7',
            uId: 'ab5abfa4-aa0e-47ac-a1a2-bc1157c59eb6',
            updatedBy: 'system',
            updatedByName: 'system',
            updatedOn: '2025-01-16T08:44:30.694Z',
            updatedOnTs: 1737017070694,
            version: 19,
            commercialLease: {
              commencementDate: '2025-01-01T00:00:00',
              endingDate: '2030-01-01T00:00:00',
              renewalOption: '5 years',
              purchaseOption: 'None',
              sizeType: 'Square Feet',
              size: 5000,
            },
          },
        };
      }

      // Check if we have the required data
      const currentVersionId = versionId;
      const currentStateId = pages[0]?.stateUId || stateUId;

      if (!currentVersionId || !currentStateId) {
        showSnackbar('Missing required data for validation test', 'error');
        resetValidationStates();
        return;
      }
      // if the document Type is isTransactionDocument or both isComplianceDocument and isTransactionDocument then role should be sent to the API
      let role = '';
      if (documentTypeData?.isTransactionDocument || (documentTypeData?.isComplianceDocument && documentTypeData?.isTransactionDocument)) {
        role = userFromApi?.roleEntity?.roleShortForm || '';
      }
      // Initial API call to start the validation process
      try {
        setIsTestLoading(true);
        await testActualPdfDocumentVersion(currentVersionId, currentStateId, assignedToName, TransactionalData, role);
        setIsTestLoading(false);
      } catch (error) {
        setIsTestLoading(false);
        console.error('Error in initial validation API call:', error);
      }

      // Progress update interval (every 1 second)
      let progressCount = 0;
      const progressInterval = setInterval(() => {
        if (isValidationCompleteRef.current) {
          return;
        }

        progressCount++;
        setProgress((prev) => {
          const newProgress = prev >= 95 ? 10 : prev + 10; // Reset to 10 instead of 0 to show activity
          return newProgress;
        });
      }, 2000);

      progressIntervalRef.current = progressInterval;

      const handleDocAiFailure = (response: any): boolean => {
        const status = String(response?.metaDataStatus || '').toLowerCase();
        if (status !== 'failed' || !response?.docAiFailureMessage) {
          return false;
        }
        isValidationCompleteRef.current = true;
        setIsValidationComplete(true);
        cleanupValidation();
        setLoading1(false);
        setIsValidationRunning(false);
        setProgress(100);
        showSnackbar(`Validation service unavailable, try again. Error: ${stripDocAiFailurePrefix(response.docAiFailureMessage)}`, 'error');
        return true;
      };

      // API polling interval (every 5 seconds)
      const apiInterval = setInterval(async () => {
        try {
          // Skip polling if validation is already complete
          if (isValidationCompleteRef.current) {
            return;
          }

          // Increment API call counter first
          apiCallCountRef.current++;

          // Check if we've reached the maximum number of API calls (2)
          if (apiCallCountRef.current > 2) {
            const response = await getDocumentMetaDataByDocumentUId(currentVersionId, currentStateId);

            if (handleDocAiFailure(response)) {
              return;
            }

            setDocumentMetadata(response);
            // Refresh escalation data from API
            await fetchEscalationData();

            isValidationCompleteRef.current = true;
            setIsValidationComplete(true);
            cleanupValidation();
            setLoading1(false);
            setIsValidationRunning(false);
            setProgress(100);
            showSnackbar('Validation test completed', 'success');
            return;
          }

          const response = await getDocumentMetaDataByDocumentUId(currentVersionId, currentStateId);

          if (handleDocAiFailure(response)) {
            return;
          }

          // Check if actualSampleTestedOn has changed from the initial value
          let actualSampleChanged = false;
          if (response && response.actualSampleTestedOn !== undefined) {
            const currentTestedOn = response.actualSampleTestedOn;
            actualSampleChanged = currentTestedOn !== lastTestedOn;
          }

          // Check if response has meaningful validation data
          let hasValidationData = false;
          if (response && response.metadata && response.metadata.length > 0) {
            hasValidationData = response.metadata.some((page: any) => {
              const hasValidationResults = page.validationFields && page.validationFields.length > 0 && page.validationFields.some((field: any) => field.validationResult !== undefined);

              const hasRequiredFieldsResults = page.requiredFields && page.requiredFields.length > 0 && page.requiredFields.some((field: any) => field.validationResult !== undefined);

              const hasExtractedFieldsResults = page.extractedFields && page.extractedFields.length > 0 && page.extractedFields.some((field: any) => field.value !== undefined);

              return hasValidationResults || hasRequiredFieldsResults || hasExtractedFieldsResults;
            });
          }

          // Complete validation if either condition is met
          if (actualSampleChanged || hasValidationData) {
            // Set completion flag immediately
            isValidationCompleteRef.current = true;
            setIsValidationComplete(true);
            // Clean up intervals
            cleanupValidation();
            // Update states
            setLoading1(false);
            setProgress(100);
            setIsValidationRunning(false);

            const successMessage = actualSampleChanged ? 'Validation tests completed - actual sample has been tested' : 'Validation tests completed with results';
            showSnackbar(successMessage, 'success');
            // Update the document metadata in the store with the new response
            setDocumentMetadata(response);
            // Refresh escalation data from API
            await fetchEscalationData();

            return;
          }
        } catch (error) {
          console.error('Error polling validation results:', error);

          // Stop polling on critical errors
          if (error instanceof Error && error.message.includes('404')) {
            isValidationCompleteRef.current = true;
            setIsValidationComplete(true);
            cleanupValidation();
            resetValidationStates();
            showSnackbar('Document not found - please check the URL', 'error');
          }
        }
      }, 6500); // Poll every 5 seconds instead of 10

      apiIntervalRef.current = apiInterval;

      // Set a timeout to stop polling after 20 seconds (fallback in case API call limit doesn't trigger)
      const timeout = setTimeout(() => {
        isValidationCompleteRef.current = true;
        setIsValidationComplete(true);
        cleanupValidation();

        setLoading1(false);
        setIsValidationRunning(false);
        setProgress(100);
        showSnackbar('Validation test timeout after 20 seconds - no completion conditions met', 'warning');
      }, 20000); // 20 seconds timeout

      timeoutRef.current = timeout;
    } catch (error) {
      console.error('Error starting validation tests:', error);
      resetValidationStates();
      cleanupValidation();
      showSnackbar('Failed to start validation tests', 'error');
    }
  };

  const handleCopyAndEdit = async () => {
    try {
      const response = await copyPdfDocumentVersion(versionId || '', stateUId || '');
      if (response) {
        setDeleteDialogOpen(false);
        setCopyLoading(true);

        // Show spinner with background blur for 5 seconds before refreshing data
        setTimeout(() => {
          setCopyLoading(false);
          showSnackbar('Document copied successfully!', 'success');
          // Refresh document metadata after spinner is hidden
          navigate(`/documents/${documentId}/${stateUId}`);
        }, 5000);
      } else {
        setDeleteDialogOpen(false);
      }
    } catch (error) {
      console.error('Error copying document:', error);
      setDeleteDialogOpen(false);
    }
  };

  const handleConfirm = async () => {
    try {
      const currentVersionId = versionId || '';
      const currentStateId = pages[0]?.stateUId || stateUId || '';

      if (status === 'Ready-For-Production') {
        showSnackbar('Document is already approved', 'error');
        return;
      }

      if (!currentVersionId || !currentStateId) {
        showSnackbar('Missing required data for approval', 'error');
        return;
      }
      // if the document Type is isTransactionDocument or both isComplianceDocument and isTransactionDocument then role should be sent to the API
      let role = '';
      if (documentTypeData?.isTransactionDocument || (documentTypeData?.isComplianceDocument && documentTypeData?.isTransactionDocument)) {
        role = userFromApi?.roleEntity?.roleShortForm || '';
      }
      const response = await approvePdfDocumentVersion(currentVersionId, currentStateId, location.href, role);
      if (response.data) {
        setConfirmationDialogOpen(false);
        showSnackbar('Document approved successfully!', 'success');
        const response = await getDocumentMetaDataByDocumentUId(currentVersionId, currentStateId);
        if (response) {
          setDocumentMetadata(response);
          // Refresh escalation data from API
          await fetchEscalationData();
        }
      }
    } catch (error) {
      showSnackbar('Document approved unsuccessfull!', 'error');
    }
  };

  const handleEscalate = async (reason: string) => {
    const currentVersionId = versionId || '';
    const currentStateId = pages[0]?.stateUId || stateUId || currentStateUid || '';

    if (url === '') {
      showSnackbar('Please upload an actual sample document first', 'error');
      return;
    }

    // Store previous state for rollback on failure
    const previousEscalationData = escalationData ? { ...escalationData } : null;
    const previousTrackedStatus = trackedEscalationStatus;

    setEscalatingDocument(true);
    try {
      // Immediately update escalation state optimistically to update button (before API call)
      setEscalationData((prev: any) => ({
        ...prev,
        status: 'Escalated',
        escalatedBy: userFromApi?.email || '',
        escalatedOn: new Date().toISOString(),
        escalationComment: reason,
        canCreateNew: false,
      }));
      setTrackedEscalationStatus('Escalated');

      const response = await escalatePdfDocumentVersion(currentVersionId, currentStateId, 'Escalated', reason, location.href);

      if (response.data) {
        setEscalationDialogOpen(false);
        showSnackbar('Document escalated successfully!', 'success');

        // Fetch document metadata
        const docResponse = await getDocumentMetaDataByDocumentUId(currentVersionId, currentStateId);
        if (docResponse) {
          setDocumentMetadata(docResponse);
        }

        // Fetch escalation data from API to get complete data (with slight delay for backend processing)
        setTimeout(async () => {
          await fetchEscalationData();
        }, 500);
      } else {
        // Rollback optimistic update on failure
        setEscalationData(previousEscalationData);
        setTrackedEscalationStatus(previousTrackedStatus);
        showSnackbar('Failed to escalate document', 'error');
      }
    } catch (error) {
      console.error('Error escalating document:', error);
      // Rollback optimistic update on error
      setEscalationData(previousEscalationData);
      setTrackedEscalationStatus(previousTrackedStatus);
      showSnackbar('Failed to escalate document', 'error');
    } finally {
      setEscalatingDocument(false);
    }
  };

  const handleUploadActualDocument = () => {
    setUploadOpen(true);
  };

  const handleUploadSubmit = async (formData: Record<string, any>) => {
    try {
      setLoading(true);
      const formDataToSend = new FormData();
      formDataToSend.append('actualdocument', formData.file);
      const metadata = {
        documentUId: versionId || '',
        stateUId: pages[0]?.stateUId || stateUId || currentStateUid || '',
      };
      formDataToSend.append('replaceData', JSON.stringify(metadata));
      const response = await addActualSample(formDataToSend);

      if (response) {
        showSnackbar('Document uploaded successfully', 'success');
        setLoading(false);
        setUploadOpen(false);
        const response = await getDocumentMetaDataByDocumentUId(versionId || '', pages[0]?.stateUId || stateUId || currentStateUid || '');
        if (response) {
          setDocumentMetadata(response);
          // Refresh escalation data from API
          await fetchEscalationData();
        }
        setFormData({});
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      showSnackbar("Couldn't save changes. Please try again", 'error');
    }
  };

  const handleAddTitles = async (data: UpdateTitles) => {
    try {
      setLoading(true);
      const response = await updatePdfDocumentTitle(data);
      if (response) {
        showSnackbar('Document titles updated successfully', 'success');
        setLoading(false);
        setAddTitlesDialog(false);
        // Refresh document type data
        await getDocumentType();
      } else {
        showSnackbar("Couldn't update document titles. Please try again", 'error');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error updating document titles:', error);
      showSnackbar("Couldn't update document titles. Please try again", 'error');
      setLoading(false);
    }
  };

  const uploadDocFields: FieldConfig[] = [
    {
      name: 'file',
      label: 'Upload actual sample .pdf file',
      type: 'file',
      required: true,
      validation: { fileType: '.pdf' },
    },
  ];

  // Primary actions that are always visible
  const primaryActions = [
    {
      key: 'edit',
      label: isSkySlopeOpen ? 'Close SkySlope' : 'Edit SkySlope',
      icon: <EditIcon />,
      onClick: onEditSkySlope,
      variant: 'contained' as const,
      color: 'primary' as const,
      tooltip: isSkySlopeOpen ? (
        'Close SkySlope editor'
      ) : (
        <Box sx={{ backgroundColor: 'white', padding: 1, margin: 1, border: '1px solid #e0e0e0', zIndex: 9999 }}>
          <Typography sx={{ fontWeight: 'bold', mb: 1, fontSize: '13px' }}>Skyslope Details are mock values the AI uses when testing your document. You may update these details if needed for testing purposes.</Typography>
          <ul style={{ color: 'black', listStyleType: 'disc', paddingLeft: '20px', fontSize: '12px' }}>
            <li>Any changes will apply to all mock data in your account.</li>
            <li>Remember, the goal is not to achieve a perfect score, but to ensure that the tests are being run correctly.</li>
          </ul>
        </Box>
      ),
    },
    {
      key: 'upload',
      label: url === '' ? 'Upload Actual Sample' : 'Replace Actual Sample',
      icon: url === '' ? <UploadFileIcon /> : <DriveFileRenameOutlineOutlinedIcon />,
      onClick: url === '' ? handleUploadActualDocument : () => setUpdateActualSampleDialogOpen(true),
      variant: 'contained' as const,
      color: 'primary' as const,
      tooltip: 'Upload actual document',
    },
    {
      key: 'addTitles',
      label: 'Add Titles',
      icon: <AddTaskIcon />,
      onClick: () => setAddTitlesDialog(true),
      variant: 'contained' as const,
      color: 'secondary' as const,
      tooltip: 'Add or edit document titles and subtitles',
      disable: !documentTypeData,
    },
  ];

  // Secondary actions that can be collapsed on smaller screens
  const escalationStatus = escalationData?.status || '';
  const isEscalated = escalationStatus === 'Escalated';
  const isInProgress = escalationStatus === 'InProgress';
  const isResolved = escalationStatus === 'Resolved';
  // canCreateNew flag indicates if a new escalation can be created (no active escalation or all resolved)
  const canCreateNewEscalation = escalationData?.canCreateNew || !escalationStatus || escalationStatus === '' || escalationStatus === 'Resolved';

  // Determine button label based on role and escalation status
  const getEscalationButtonLabel = () => {
    if (canOverrideRestrictions()) {
      // Admin/Dev/Prod role
      if (isInProgress) return 'Resolve';
      if (isEscalated) return 'Assign to Me';
      if (isResolved) return 'Resolved';
      return 'Escalate to Dev';
    } else {
      // CCA/TRA role
      if (isEscalated) return 'Escalated';
      if (isInProgress) return 'In Progress';
      // When resolved or no escalation, CCA/TRA can escalate again
      return 'Escalate to Dev';
    }
  };

  const secondaryActions = [
    {
      key: 'escalate',
      label: getEscalationButtonLabel(),

      icon: <EscalationIcon />,
      onClick: async () => {
        if (canOverrideRestrictions()) {
          // Admin/Dev/Prod role actions
          if (isInProgress) {
            handleResolveEscalation();
          } else if (isEscalated) {
            handleAssignEscalationToMe();
          } else if (canCreateNewEscalation) {
            setEscalationDialogOpen(true);
          }
        } else {
          // CCA/TRA role actions - can only escalate when no active escalation
          if (canCreateNewEscalation) {
            if (status === 'Training' && lastTestedOn === '') {
              showSnackbar('Escalation is locked until Test Validation is completed', 'error');
            } else if (status === 'Training' || status === 'Testing' || status === 'Ta-Testing' || status === 'Ta-Training') {
              setEscalationDialogOpen(true);
            } else {
              showSnackbar('Escalation is only allowed for documents in Training, Testing, Ta-Training, or Ta-Testing status', 'error');
            }
          }
        }
      },
      variant: 'outlined' as const,
      color: 'warning' as const,
      tooltip: canOverrideRestrictions() ? (isInProgress ? 'Resolve escalation' : isEscalated ? 'Assign escalation to yourself' : isResolved ? 'Escalation has been resolved' : 'Escalate to development team') : isEscalated ? 'Document is escalated - waiting for assignment' : isInProgress ? 'Escalation is in progress' : status === 'Training' && lastTestedOn === '' ? 'Escalation is locked until Test Validation is completed' : 'Escalate to development team',
      // Disable for CCA/TRA when escalated or in progress, disable for Admin/Dev/Prod when resolved
      disable: status === 'Ready-For-Production' || status === 'Publish-To-Production' || status === 'Inactive' || assigningEscalation || resolvingEscalation || escalatingDocument || (!canOverrideRestrictions() && (isInProgress || isEscalated)) || (canOverrideRestrictions() && isResolved),

      loading: assigningEscalation || resolvingEscalation || escalatingDocument,
      sx:
        isInProgress || (canOverrideRestrictions() && isResolved)
          ? {
              borderColor: 'success.main',
              color: 'success.main',
              '&:hover': {
                backgroundColor: isResolved ? 'transparent' : 'success.main',
                color: isResolved ? 'success.main' : '#fff',
                borderColor: 'success.main',
              },
              '&:disabled': {
                borderColor: 'gray',
                color: 'gray',
                opacity: 0.7,
                cursor: 'not-allowed',
              },
            }
          : {
              borderColor: 'warning.dark',
              color: 'warning.dark',
              '&:hover': {
                backgroundColor: 'warning.dark',
                color: '#fff',
                borderColor: 'warning.dark',
              },
            },
    },
  ];

  // Define criticalActions inside render to get latest state
  const criticalActions = [
    {
      key: 'test',
      label: 'Test Validation',
      onClick: handleTestValidationRules,
      variant: 'contained' as const,
      color: 'info' as const,
      tooltip: 'Run validation tests',
      loading: loading1,
      progress: progress,
    },
    {
      key: 'approve',
      // if status is Ta-Ready show as Ta-Ready if status is Ta-Testing show as Approve
      label: status === 'Ta-Ready' ? 'Ta-Ready' : status === 'Ta-Testing' ? 'Approve' : status === 'Ready-For-Production' ? 'Approved' : 'Approve',
      icon: <CheckCircleIcon />,
      onClick: () => {
        if (canOverrideRestrictions()) {
          setConfirmationDialogOpen(true);
        } else if (status === 'Testing' || status === 'Ta-Testing') {
          setConfirmationDialogOpen(true);
        } else {
          showSnackbar('Approval cannot be completed until Test Validation is successfully run.', 'error');
        }
      },
      variant: 'contained' as const,
      color: 'success' as const,
      tooltip: canOverrideRestrictions() ? 'Approve document' : status === 'Testing' || status === 'Ta-Testing' || status === 'Ta-Ready' ? 'Approve document' : 'Approval is locked until Test Validation is completed',
      disable: status === 'Ready-For-Production' || status === 'Publish-To-Production' || status === 'Inactive' || isEscalated || isInProgress || (hasPermission('isComplainceTrainer') && status === 'Ta-Ready'),
      sx: {
        backgroundColor: 'success.main',
        '&:hover': {
          backgroundColor: 'success.dark',
        },
      },
    },
  ];

  const renderButton = (action: any) => {
    if (action.key === 'test') {
      return (
        <Box key={`${action.key}-${action.loading}-${action.progress}`} sx={{ position: 'relative', minWidth: isMobile ? '140px' : '180px' }}>
          <Button
            variant={action.variant}
            color={action.color}
            size="small"
            fullWidth
            disabled={action.loading}
            onClick={action.onClick}
            sx={{
              position: 'relative',
              overflow: 'hidden',
              color: '#fff',
              minHeight: '36px',
              ...action.sx,
            }}
          >
            <Typography
              sx={{
                position: 'relative',
                zIndex: 2,
                color: isTestLoading ? '#6155ea' : '#ffffff',
                width: '100%',
                textAlign: 'center',
                fontSize: isMobile ? '0.75rem' : '0.875rem',
              }}
            >
              {action.loading ? (
                isTestLoading ? (
                  <>
                    <LinearProgress
                      sx={{
                        height: 2,
                        borderRadius: 1,
                        mr: 1,
                        backgroundColor: 'rgba(17, 33, 204, 0.3)',
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: '#6155ea',
                        },
                      }}
                    />{' '}
                    Testing...
                  </>
                ) : (
                  <>
                    <CircularProgress size={16} sx={{ color: 'white', mr: 1 }} />
                    {`Running... ${action.progress}%`}
                  </>
                )
              ) : (
                action.label
              )}
            </Typography>

            {action.loading && (
              <Box
                sx={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  height: '100%',
                  width: `${action.progress}%`,
                  backgroundColor: 'rgba(14, 110, 169, 0.4)',
                  transition: 'width 0.1s linear !important',
                  animation: 'infinite',
                  animationName: 'progress-bar',
                  animationDuration: '2s',
                  animationTimingFunction: 'linear',
                  animationIterationCount: 'infinite',
                  animationDirection: 'alternate',
                  animationFillMode: 'forwards',
                  animationPlayState: 'running',
                  zIndex: 1,
                }}
              />
            )}
          </Button>
        </Box>
      );
    }
    // Special handling for escalate button when there's an active escalation or resolved (for admin/dev/prod)
    const showEscalationInfo = isEscalated || isInProgress || (canOverrideRestrictions() && isResolved);
    if (action.key === 'escalate' && showEscalationInfo) {
      return (
        <Box key={action.key} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title={action.tooltip}>
            <Button
              variant={action.variant}
              color={action.color}
              startIcon={action.loading ? <CircularProgress size={16} sx={{ color: isInProgress || isResolved ? 'success.main' : 'warning.dark' }} /> : isResolved ? null : action.icon}
              onClick={action.onClick}
              size="small"
              disabled={action.disable}
              sx={{
                whiteSpace: 'nowrap',
                minWidth: 'auto',
                px: isMobile ? 1 : 2,
                fontSize: isMobile ? '0.75rem' : '0.875rem',
                ...action.sx,
              }}
            >
              {action.loading ? (isMobile ? '' : resolvingEscalation ? 'Resolving...' : assigningEscalation ? 'Assigning...' : 'Escalating...') : isMobile ? '' : action.label}
            </Button>
          </Tooltip>

          {/* Show info icon when there's escalation data */}
          <IconButton
            ref={infoAnchorRef}
            size="small"
            sx={{
              color: 'darkblue',
              ml: 0.5,
              p: 0.5,
            }}
            onClick={(e) => {
              setInfoOpen((prev) => !prev);
              e.stopPropagation();
            }}
          >
            <Visibility fontSize="small" />
          </IconButton>
          <Popper open={infoOpen} anchorEl={infoAnchorRef.current} placement="right" sx={{ zIndex: 9999 }}>
            <ClickAwayListener onClickAway={() => setInfoOpen(false)}>
              <Box
                sx={{
                  position: 'relative',
                  top: '60px',
                  left: '10px',
                  bgcolor: 'white',
                  border: '2px solid black',
                  borderRadius: 2,
                  p: 2,
                  boxShadow: 3,
                  zIndex: 9999,
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    left: '-10px',
                    top: '18%',
                    width: 0,
                    height: 0,
                    borderTop: '10px solid transparent',
                    borderBottom: '10px solid transparent',
                    borderRight: '10px solid black',
                  },
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: '-8px',
                    top: '18%',
                    width: 0,
                    height: 0,
                    borderTop: '9px solid transparent',
                    borderBottom: '9px solid transparent',
                    borderRight: '9px solid white',
                  },
                }}
              >
                <Box width="auto" maxWidth={'250px'} height="auto" maxHeight={'400px'} sx={{ overflow: 'auto' }}>
                  {/* Escalation History Header */}
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
                    Escalation History ({escalationData?.escalationsHistory?.length || 1})
                  </Typography>

                  {/* All Escalations - Unified Format */}
                  {escalationData?.escalationsHistory && escalationData.escalationsHistory.length > 0 ? (
                    escalationData.escalationsHistory.map((esc: any, index: number) => (
                      <Box
                        key={esc.uId || index}
                        sx={{
                          mb: 1.5,
                          pb: 1.5,
                          borderBottom: index < escalationData.escalationsHistory.length - 1 ? '1px solid #eee' : 'none',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Chip label={esc.status} size="small" color={esc.status === 'Resolved' ? 'success' : esc.status === 'InProgress' ? 'info' : 'warning'} sx={{ fontSize: '10px', height: '20px' }} />
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            #{escalationData.escalationsHistory.length - index}
                          </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontSize: '12px' }}>
                          <strong>Escalated By:</strong>{' '}
                          {esc.escalatedBy
                            ?.split('@')[0]
                            .split('.')
                            .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
                            .join(' ') || 'N/A'}
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '12px' }}>
                          <strong>Escalated On:</strong> {esc.escalatedOn ? new Date(esc.escalatedOn).toLocaleString() : 'N/A'}
                        </Typography>
                        {esc.escalationComment && (
                          <Typography variant="body2" sx={{ fontSize: '12px', maxWidth: '380px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                            <strong>Reason: </strong> {esc.escalationComment ? esc.escalationComment : "' '"}
                          </Typography>
                        )}
                        <Typography variant="body2" sx={{ fontSize: '12px' }}>
                          <strong>Email:</strong> {esc.escalatedBy || 'N/A'}
                        </Typography>
                        {esc.resolvedBy && (
                          <Typography variant="body2" sx={{ fontSize: '12px' }}>
                            <strong>Resolved By:</strong>{' '}
                            {esc.resolvedBy
                              .split('@')[0]
                              .split('.')
                              .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
                              .join(' ')}
                          </Typography>
                        )}
                        {esc.resolvedOn && (
                          <Typography variant="body2" sx={{ fontSize: '12px' }}>
                            <strong>Resolved On:</strong> {new Date(esc.resolvedOn).toLocaleString()}
                          </Typography>
                        )}
                        {(esc.jiraCardUrl || (index === 0 && JiraEscationCardLink)) && (
                          <Typography variant="body2" sx={{ fontSize: '12px' }}>
                            <strong>Jira:</strong>{' '}
                            <a href={esc.jiraCardUrl || JiraEscationCardLink} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2' }}>
                              {(esc.jiraCardUrl || JiraEscationCardLink)?.split('/').pop()}
                            </a>
                          </Typography>
                        )}
                      </Box>
                    ))
                  ) : (
                    /* Fallback for single escalation without history array */
                    <Box sx={{ mb: 1.5, pb: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Chip label={escalationData?.status || 'Escalated'} size="small" color={escalationData?.status === 'Resolved' ? 'success' : escalationData?.status === 'InProgress' ? 'info' : 'warning'} sx={{ fontSize: '10px', height: '20px' }} />
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          #1
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ fontSize: '12px' }}>
                        <strong>Escalated By:</strong>{' '}
                        {(escalationData?.escalatedBy || escalatedBy)
                          ?.split('@')[0]
                          .split('.')
                          .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
                          .join(' ') || 'N/A'}
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: '12px' }}>
                        <strong>Escalated On:</strong> {escalationData?.escalatedOn || escalatedOn ? new Date(escalationData?.escalatedOn || escalatedOn).toLocaleString() : 'N/A'}
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: '12px', maxWidth: '380px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                        <strong>Reason: </strong> {escalationData?.escalationComment || escalationComment || " ' '"}
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: '12px' }}>
                        <strong>Email:</strong> {escalationData?.escalatedBy || escalatedBy || 'N/A'}
                      </Typography>
                      {escalationData?.resolvedBy && (
                        <Typography variant="body2" sx={{ fontSize: '12px' }}>
                          <strong>Resolved By:</strong>{' '}
                          {escalationData.resolvedBy
                            .split('@')[0]
                            .split('.')
                            .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
                            .join(' ')}
                        </Typography>
                      )}
                      {escalationData?.resolvedOn && (
                        <Typography variant="body2" sx={{ fontSize: '12px' }}>
                          <strong>Resolved On:</strong> {new Date(escalationData.resolvedOn).toLocaleString()}
                        </Typography>
                      )}
                      {(escalationData?.jiraCardUrl || JiraEscationCardLink) && (
                        <Typography variant="body2" sx={{ fontSize: '12px' }}>
                          <strong>Jira:</strong>{' '}
                          <a href={escalationData?.jiraCardUrl || JiraEscationCardLink} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2' }}>
                            {(escalationData?.jiraCardUrl || JiraEscationCardLink)?.split('/').pop()}
                          </a>
                        </Typography>
                      )}
                    </Box>
                  )}
                </Box>
              </Box>
            </ClickAwayListener>
          </Popper>
        </Box>
      );
    }

    // Special handling for approve button when status is "Ready-For-Production"
    if (action.key === 'approve' && status === 'Ready-For-Production' && JiraApprovalCardLink) {
      return (
        <Box key={action.key} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Tooltip title={action.tooltip}>
            <Button
              variant={action.variant}
              color={action.color}
              startIcon={action.icon}
              onClick={action.onClick}
              size="small"
              disabled={action.disable}
              sx={{
                whiteSpace: 'nowrap',
                minWidth: 'auto',
                px: isMobile ? 1 : 2,
                fontSize: isMobile ? '0.75rem' : '0.875rem',
                ...action.sx,
              }}
            >
              {isMobile ? '' : action.label}
            </Button>
          </Tooltip>

          <IconButton
            ref={infoAnchorRef}
            size="small"
            sx={{
              color: 'darkblue',
              ml: 0.5,
              p: 0.5,
            }}
            onClick={(e) => {
              setInfoOpen((prev) => !prev);
              e.stopPropagation();
            }}
          >
            <Visibility fontSize="small" />
          </IconButton>
          <Popper open={infoOpen} anchorEl={infoAnchorRef.current} placement="right" sx={{ zIndex: 9999 }}>
            <ClickAwayListener onClickAway={() => setInfoOpen(false)}>
              <Box
                sx={{
                  position: 'relative',
                  bgcolor: 'white',
                  border: '2px solid black',
                  borderRadius: 2,
                  p: 2,
                  boxShadow: 3,
                  zIndex: 9999,
                }}
              >
                <Box width="auto" maxWidth={'300px'} height="auto" maxHeight={'400px'} sx={{ overflow: 'auto' }}>
                  <Typography variant="body2" sx={{ color: 'black', fontWeight: 'bold' }}>
                    Jira Approved Card Link:{' '}
                    <span style={{ fontWeight: 'normal', color: 'blue', textDecoration: 'underline' }}>
                      <a href={JiraApprovalCardLink} target="_blank" rel="noopener noreferrer">
                        {JiraApprovalCardLink}
                      </a>
                    </span>
                  </Typography>
                </Box>
              </Box>
            </ClickAwayListener>
          </Popper>
        </Box>
      );
    }

    // For escalate button, add escalation history badge
    if (action.key === 'escalate' && escalationData?.escalationsHistory && escalationData.escalationsHistory.length > 0) {
      return (
        <Box key={action.key} sx={{ position: 'relative', display: 'inline-flex' }}>
          <Tooltip title={action.tooltip}>
            <Button
              variant={action.variant}
              color={action.color}
              startIcon={action.loading ? <CircularProgress size={16} sx={{ color: action.color === 'warning' ? 'warning.dark' : 'inherit' }} /> : action.icon}
              onClick={action.onClick}
              size="small"
              disabled={action.disable}
              sx={{
                whiteSpace: 'nowrap',
                minWidth: 'auto',
                px: isMobile ? 1 : 2,
                fontSize: isMobile ? '0.75rem' : '0.875rem',
                ...action.sx,
              }}
            >
              {action.loading ? (isMobile ? '' : resolvingEscalation ? 'Resolving...' : assigningEscalation ? 'Assigning...' : 'Escalating...') : isMobile ? '' : action.label}
            </Button>
          </Tooltip>
          {/* Escalation History Count Badge */}
          <EscalationCount escalationsHistory={escalationData.escalationsHistory} />
        </Box>
      );
    }

    // Helper function to get the appropriate loading text for escalation button
    const getLoadingText = () => {
      if (action.key === 'escalate') {
        if (resolvingEscalation) return 'Resolving...';
        if (assigningEscalation) return 'Assigning...';
        if (escalatingDocument) return 'Escalating...';
      }
      return 'Loading...';
    };

    return (
      <Tooltip key={action.key} title={action.tooltip}>
        <Button
          variant={action.variant}
          color={action.color}
          startIcon={action.loading ? <CircularProgress size={16} sx={{ color: action.color === 'warning' ? 'warning.dark' : 'inherit' }} /> : action.icon}
          onClick={action.onClick}
          size="small"
          disabled={action.disable}
          sx={{
            whiteSpace: 'nowrap',
            minWidth: 'auto',
            px: isMobile ? 1 : 2,
            fontSize: isMobile ? '0.75rem' : '0.875rem',
            ...action.sx,
          }}
        >
          {action.loading ? (isMobile ? '' : getLoadingText()) : isMobile ? '' : action.label}
        </Button>
      </Tooltip>
    );
  };

  return (
    <Box
      sx={{
        p: 1,
        backgroundColor: 'background.paper',
        borderRadius: 2,
        boxShadow: 1,
      }}
    >
      {/* Main Header Row */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Title as Read-only Input Field */}
        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
            mr: 1,
            position: 'relative',
          }}
        >
          <Tooltip title={title} placement="bottom-start" arrow>
            <Typography
              sx={{
                width: '100%',
                backgroundColor: 'background.default',
                fontSize: isMobile ? '1.2rem' : '1.25rem',
                fontWeight: 600,
                fontFamily: 'inherit',
                padding: '8px 12px',
                outline: 'none',
                cursor: 'pointer',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                borderRadius: 1,
              }}
            >
              {title}
            </Typography>
          </Tooltip>
        </Box>

        {/* Action Buttons */}
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            flexWrap: 'nowrap',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          {/* Primary Actions - Always Visible */}
          {primaryActions.map(renderButton)}

          {/* Secondary Actions - Responsive */}
          {!isSmallScreen && (
            <>
              {secondaryActions.map(renderButton)}
              <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
            </>
          )}

          {/* Critical Actions - Always Visible */}
          {criticalActions.map(renderButton)}

          {/* More Actions Button for Small Screens */}
          {isSmallScreen && (
            <Tooltip title={showMoreActions ? 'Show less actions' : 'Show more actions'}>
              <IconButton onClick={() => setShowMoreActions(!showMoreActions)} size="small" sx={{ ml: 1 }}>
                {showMoreActions ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>

      {/* Collapsible Secondary Actions for Small Screens */}
      {isSmallScreen && (
        <Collapse in={showMoreActions}>
          <Divider sx={{ my: 1 }} />
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
            }}
          >
            {secondaryActions.map(renderButton)}
          </Box>
        </Collapse>
      )}

      {/* Form Dialogs */}
      <FormDialog open={uploadOpen} title="Upload Actual Sample" fields={uploadDocFields} onClose={() => setUploadOpen(false)} onSubmit={handleUploadSubmit} formData={formData} loading={loading} />

      <ConfirmationDialog
        isRejection={false}
        open={confirmationDialogOpen}
        onClose={() => setConfirmationDialogOpen(false)}
        onConfirm={handleConfirm}
        needNoComment={true}
        title="Approve Document"
        description={
          <>
            Are you sure you want to approve the document? This cannot be reverted! This will be directly marked as <strong style={{ color: 'black', fontWeight: 700 }}>Ready for Production</strong>.
          </>
        }
      />

      <ConfirmationDialog
        open={escalationDialogOpen}
        onClose={() => setEscalationDialogOpen(false)}
        onConfirm={handleEscalate}
        isRejection={true}
        needNoComment={false}
        title="Escalate Document To Development Team"
        description={
          <>
            Are you sure you want to Escalate the document? This cannot be reverted! This will be marked as <strong style={{ color: 'black', fontWeight: 700 }}>Escalated</strong>.
          </>
        }
      />
      <ConfirmationDialog open={updateActualSampleDialogOpen} onClose={() => setUpdateActualSampleDialogOpen(false)} onConfirm={() => setUploadOpen(true)} isRejection={true} needNoComment={true} title={`Replace "${title}" Actual Sample`} description={<>Are you sure you want to Replace the actual sample? This cannot be reverted! This will replace the actual sample with the new one.</>} />

      <DocumentDialogBox
        open={addTitlesDialog}
        title={documentTypeData?.documentName || 'Add Document Titles'}
        onClose={() => setAddTitlesDialog(false)}
        formData={{
          uId: documentTypeData?.uId ?? '',
          stateUId: documentTypeData?.stateUId ?? '',
          subTitle: !documentTypeData?.subTitle || documentTypeData.subTitle.length === 0 ? ['Subtitle 1', 'Subtitle 2'] : documentTypeData.subTitle,
          title: documentTypeData?.title || 'Document Title',
          sla: documentTypeData?.sla ?? 0,
          possibleTitles: !documentTypeData?.possibleTitles || documentTypeData.possibleTitles.length === 0 ? ['Title Option 1', 'Title Option 2'] : documentTypeData.possibleTitles,
          subtitlePrompt: documentTypeData?.subtitlePrompt || '',
        }}
        onSubmit={handleAddTitles}
      />
      <DeleteDialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} onConfirm={() => handleCopyAndEdit()} title="Published Document - Editing Restricted" description="This document is already published to production and cannot be edited directly. To make changes, you must create a copy. Once copied, you'll be redirected to the version page where you can safely make edits." confirmButtonText="Copy and Edit Document" />
      <Backdrop sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }} open={copyLoading}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <CircularProgress color="inherit" />
          <Typography variant="h6" sx={{ color: '#fff' }}>
            Creating copy...
          </Typography>
        </Box>
      </Backdrop>
    </Box>
  );
};

export default TestHeader;
