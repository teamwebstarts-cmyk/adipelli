import React, { useState, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  StatusBar,
  Keyboard,
  KeyboardAvoidingView,
} from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
// import { Camera, MapPin, Upload, CheckCircle, Clock, ChevronRight, Store, FileText } from 'lucide-react';
import {
  MapPin,
  Upload,
  CheckCircle,
  Clock,
  ChevronRight,
  ChevronDown,
  Store,
  FileText,
  ChevronLeft,
  X,
  UserPlus,
  Users,
  Trash2,
  Check,
  Plus,
  UserCircle2,
  Mail,
  Lock,
  Sparkles,
  AlertTriangle,
} from "lucide-react-native";
import { Dropdown } from "react-native-element-dropdown";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { styles } from "./styles"
import { storeService, uploadService, userService, categoryService, companyService } from "../../services";
import { locationService } from "../../services/location";
import { useAuth } from "../../hooks/useAuth";
import { UserRole } from "@adipeli/shared-types/src/user";
import { useEffect } from "react";
import { pickPhotoForStore, pickDocumentOnly, validateFileSize } from "../../utils/imagePickerHelper";
import { getCurrentLocation, reverseGeocode, reverseGeocodeStructured } from "../../utils/locationHelper";
import MapView, { Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT } from "react-native-maps";
import { LocationPicker } from "../../components/LocationPicker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFeedback } from "../../components/FeedbackSystem";
import { Skeleton, SkeletonCard } from "../../components/SkeletonLoader";
import { handleError } from "../../utils/errorHandler";
import { ModalDimmedBackdrop } from "../../components/ModalDimmedBackdrop";

interface UploadedFile {
  url: string;
  originalName: string;
}

/** One day's schedule: closed, 24hr, or open/close in 24h "HH:mm" */
export type OpeningHoursEntry = {
  day: string;
  isClosed?: boolean;
  is24hr?: boolean;
  open?: string;
  close?: string;
};

const WEEK_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

const SETUP_STEP_LABELS = ["Store", "Location", "Documents", "Review"] as const;

function formatTime24to12(hhmm: string): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? "am" : "pm";
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function parseHHmmToDate(hhmm: string): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return d;
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

function formatDateToHHmm(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

function defaultOpeningHours(): OpeningHoursEntry[] {
  return WEEK_DAYS.map((day) => ({ day, isClosed: true }));
}

export type StoreHoursType = "24x7" | "byDay";

/** Returns true if the category (e.g. "Gas_Station" or "Gas Station") is gas station. */
function isGasStationCategory(cat: string): boolean {
  return String(cat).toLowerCase().replace(/_/g, " ") === "gas station";
}

function splitGasPrice(value: string | undefined | null) {
  const safe = String(value ?? "");
  const [intRaw = "", fracRaw = ""] = safe.split(".");
  return {
    intPart: intRaw.replace(/\D/g, "").slice(0, 1),
    fracPart: fracRaw.replace(/\D/g, "").slice(0, 2),
  };
}

function buildGasPrice(intPart: string, fracPart: string) {
  const intClean = intPart.replace(/\D/g, "").slice(0, 1);
  const fracClean = fracPart.replace(/\D/g, "").slice(0, 2);
  if (!intClean && !fracClean) return "";
  if (!fracClean) return intClean;
  return `${intClean}.${fracClean}`;
}

/** Parse raw digit input into gas price string. Max 1 int + 2 frac. Dot placed automatically. */
function parseGasPriceFromDigits(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 3);
  if (!digits) return "";
  if (digits.length <= 1) return digits;
  const intPart = digits.slice(0, 1);
  const fracPart = digits.slice(1).slice(0, 2);
  return `${intPart}.${fracPart}`;
}

export type GasPriceUnit = "LTR" | "GALLON";

interface FormData {
  storeName: string;
  categories: string[];
  companyId?: string | null;
  gasStationPrice: string;
  gasStationPriceUnit: GasPriceUnit;
  gasStationPriceRegularCash: string;
  gasStationPriceRegularCredit: string;
  gasStationPriceMidgradeCash: string;
  gasStationPriceMidgradeCredit: string;
  gasStationPriceDieselCash: string;
  gasStationPriceDieselCredit: string;
  storeHoursType: StoreHoursType;
  openingHours: OpeningHoursEntry[];
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  latitude: string;
  longitude: string;
  storePhotos: UploadedFile[];
  gstDocument: UploadedFile | null;
  licenseDocument: UploadedFile | null;
}

interface ValidationErrors {
  storeName?: string;
  companyId?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

const STORE_SETUP_STORAGE_KEY = '@store_setup_form_data';
const STORE_SETUP_STEP_KEY = '@store_setup_current_step';

const StoreSetupWizard = () => {
  const { user, store: existingStore, isLoading: authLoading, refreshAuthInfo } = useAuth();
  const feedback = useFeedback();

  const [currentStep, setCurrentStep] = useState(1);
  const [isEditingExistingStore, setIsEditingExistingStore] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    storeName: "",
    categories: [],
    companyId: null,
    gasStationPrice: "",
    gasStationPriceUnit: "GALLON",
    gasStationPriceRegularCash: "",
    gasStationPriceRegularCredit: "",
    gasStationPriceMidgradeCash: "",
    gasStationPriceMidgradeCredit: "",
    gasStationPriceDieselCash: "",
    gasStationPriceDieselCredit: "",
    storeHoursType: "byDay",
    openingHours: defaultOpeningHours(),
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    zipCode: "",
    latitude: "",
    longitude: "",
    storePhotos: [],
    gstDocument: null,
    licenseDocument: null,
  });
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingType, setUploadingType] = useState<"photo" | "gst" | "license" | null>(null); // Track which upload is active
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [showStoreManagers, setShowStoreManagers] = useState(false);
  const [storeManagers, setStoreManagers] = useState<any[]>([]);
  const [isLoadingManagers, setIsLoadingManagers] = useState(false);
  const [showAddManagerModal, setShowAddManagerModal] = useState(false);
  const [newManagerData, setNewManagerData] = useState({ name: '', email: '', password: '' });
  const [isAddingManager, setIsAddingManager] = useState(false);
  const [showGasPriceModal, setShowGasPriceModal] = useState(false);
  const [gasPriceEdit, setGasPriceEdit] = useState("");
  const [gasPriceRegularCash, setGasPriceRegularCash] = useState("");
  const [gasPriceRegularCredit, setGasPriceRegularCredit] = useState("");
  const [gasPriceMidgradeCash, setGasPriceMidgradeCash] = useState("");
  const [gasPriceMidgradeCredit, setGasPriceMidgradeCredit] = useState("");
  const [gasPriceDieselCash, setGasPriceDieselCash] = useState("");
  const [gasPriceDieselCredit, setGasPriceDieselCredit] = useState("");
  const [savingGasPrice, setSavingGasPrice] = useState(false);
  const [showStoreHoursModal, setShowStoreHoursModal] = useState(false);
  const [storeHoursModalType, setStoreHoursModalType] = useState<StoreHoursType>("byDay");
  const [openingHoursModal, setOpeningHoursModal] = useState<OpeningHoursEntry[]>(() => defaultOpeningHours());
  const [savingStoreHours, setSavingStoreHours] = useState(false);
  const [timePickerFor, setTimePickerFor] = useState<{ day: string; field: "open" | "close"; context: "wizard" | "modal" } | null>(null);
  const [timePickerTempDate, setTimePickerTempDate] = useState<Date>(() => new Date());
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState<{ placeId: string; description: string }[]>([]);
  const [isLoadingAddressSuggestions, setIsLoadingAddressSuggestions] = useState(false);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const navigation = useNavigation();
  const isInitialMount = useRef(true);
  const isRestoringState = useRef(false);
  const isUploading = useRef(false); // Flag to prevent navigation during uploads
  const isLocationPickerOpen = useRef(false); // Flag to prevent navigation when location picker is open
  const suppressAddressAutocompleteRef = useRef(false); // Prevent dropdown re-opening after programmatic address fills
  const stepScrollRef = useRef<ScrollView | null>(null);
  const previousVerifiedRef = useRef<boolean | undefined>(existingStore?.verified);

  const updateGasPriceRaw = useCallback((field: keyof FormData, text: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: parseGasPriceFromDigits(text),
    }));
  }, []);

  // Footer safe-area padding stacks with KeyboardAvoidingView and looks like a gap above the keyboard.
  // Android: expo resize + KAV padding double-shifts — only use KAV on iOS.
  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const subShow = Keyboard.addListener(showEvt, () => setKeyboardVisible(true));
    const subHide = Keyboard.addListener(hideEvt, () => setKeyboardVisible(false));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  // Save form data to AsyncStorage whenever it changes
  useEffect(() => {
    if (!isRestoringState.current && !isSubmitted) {
      const saveFormData = async () => {
        try {
          await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
          await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());
        } catch (err) {
          console.error('Error saving form data:', err);
        }
      };
      saveFormData();
    }
  }, [formData, currentStep, isSubmitted]);

  // Restore form data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const restoreFormData = async () => {
        try {
          // Don't restore if we just submitted successfully, uploading, or location picker is open
          if (isSubmitted || isUploading.current || isLocationPickerOpen.current) {
            console.log('[StoreSetup] Skipping restore - submitted:', isSubmitted, 'uploading:', isUploading.current, 'locationPicker:', isLocationPickerOpen.current);
            return;
          }

          const savedFormData = await AsyncStorage.getItem(STORE_SETUP_STORAGE_KEY);
          const savedStep = await AsyncStorage.getItem(STORE_SETUP_STEP_KEY);

          if (savedFormData) {
            isRestoringState.current = true;
            try {
              const parsedData = JSON.parse(savedFormData);
              // Normalize categories: support legacy single category or new categories array
              const categories = Array.isArray(parsedData.categories) && parsedData.categories.length > 0
                ? parsedData.categories
                : (parsedData.category != null && parsedData.category !== ""
                  ? [parsedData.category]
                  : []);
              const gasUnit: GasPriceUnit = "GALLON";
              const normalized = {
                ...parsedData,
                categories,
                gasStationPrice: parsedData.gasStationPrice ?? "",
                gasStationPriceUnit: gasUnit,
                gasStationPriceRegularCash: parsedData.gasStationPriceRegularCash ?? "",
                gasStationPriceRegularCredit: parsedData.gasStationPriceRegularCredit ?? "",
                gasStationPriceMidgradeCash: parsedData.gasStationPriceMidgradeCash ?? "",
                gasStationPriceMidgradeCredit: parsedData.gasStationPriceMidgradeCredit ?? "",
                gasStationPriceDieselCash: parsedData.gasStationPriceDieselCash ?? "",
                gasStationPriceDieselCredit: parsedData.gasStationPriceDieselCredit ?? "",
              };
              if (normalized.category != null) delete normalized.category;
              if (!Array.isArray(normalized.openingHours) || normalized.openingHours.length === 0) {
                normalized.openingHours = defaultOpeningHours();
              } else {
                const byDay = new Map((normalized.openingHours as OpeningHoursEntry[]).map((e) => [e.day, e]));
                normalized.openingHours = WEEK_DAYS.map((day) => byDay.get(day) || { day, isClosed: true });
              }
              if (normalized.storeHoursType !== "24x7" && normalized.storeHoursType !== "byDay") {
                const all24 = normalized.openingHours.every((e: OpeningHoursEntry) => e.is24hr === true);
                normalized.storeHoursType = all24 ? "24x7" : "byDay";
              }
              // Only restore if we don't already have form data or if saved data is more recent
              // This prevents overwriting state when coming back from picker
              if (!formData.storeName || parsedData.storeName) {
                setFormData(normalized);
              }
              if (savedStep) {
                const step = parseInt(savedStep, 10);
                if (step > 0 && step <= 4) {
                  setCurrentStep(step);
                }
              }
            } catch (parseErr) {
              console.error('Error parsing saved form data:', parseErr);
            }
            // Reset flag after state is restored
            setTimeout(() => {
              isRestoringState.current = false;
            }, 100);
          }
        } catch (err) {
          console.error('Error restoring form data:', err);
        }
      };

      restoreFormData();
      // Intentionally omit formData.storeName: restoring on every keystroke would overwrite
      // the input with stale AsyncStorage and drop characters when typing quickly.
    }, [isSubmitted])
  );

  // Check if store already exists when component loads (only on initial mount)
  // Don't run this if we're in the middle of setting up a store (have saved form data) or uploading
  useEffect(() => {
    const checkExistingStore = async () => {
      // Don't check if we're uploading or location picker is open - this prevents navigation
      if (isUploading.current || isLocationPickerOpen.current) {
        console.log('[StoreSetup] Skipping store check - upload:', isUploading.current, 'locationPicker:', isLocationPickerOpen.current);
        return;
      }

      if (isInitialMount.current && !authLoading && existingStore) {
        // Check if user has saved form data - if yes, they're in the middle of setup
        const savedFormData = await AsyncStorage.getItem(STORE_SETUP_STORAGE_KEY);

        if (!savedFormData) {
          // No saved form data - store already exists, default to approval screen
          setIsSubmitted(true);
          // Clear any stale saved form data
          AsyncStorage.removeItem(STORE_SETUP_STORAGE_KEY);
          AsyncStorage.removeItem(STORE_SETUP_STEP_KEY);
        }
        // If savedFormData exists, user is in the middle of setup - don't redirect
      }
      isInitialMount.current = false;
    };

    checkExistingStore();
  }, [authLoading, existingStore]);

  // Notify once when store becomes verified after previously being unverified
  useEffect(() => {
    const currentVerified = existingStore?.verified;
    const previousVerified = previousVerifiedRef.current;

    if (previousVerified === false && currentVerified === true) {
      feedback.success("Your store changes were verified by admin.");
    }

    previousVerifiedRef.current = currentVerified;
  }, [existingStore?.verified, feedback]);

  // Fetch categories dynamically
  useEffect(() => {
    // Only fetch categories if auth is not loading
    if (authLoading) return;

    const fetchCategories = async () => {
      setIsLoadingCategories(true);
      try {
        const fetchedCategories = await categoryService.find({ type: "store" });
        // Extract category names from the fetched categories
        const categoryNames = fetchedCategories
          .map((cat) => cat.name)
          .filter((name): name is string => Boolean(name)); // Filter out any undefined/null names
        setCategories(categoryNames.length > 0 ? categoryNames : ["Other"]); // Fallback to "Other" if no categories
      } catch (err: any) {
        console.error("Error fetching categories:", err);
        // Fallback to default categories on error
        setCategories(["Restaurant", "Grocery", "Fashion", "Electronics", "Pharmacy", "Other"]);
        const errorMessage = handleError(err, 'StoreSetup');
        feedback.error(`Failed to load categories: ${errorMessage}`);
      } finally {
        setIsLoadingCategories(false);
      }
    };

    fetchCategories();
  }, [authLoading]);

  // Fetch companies dynamically
  useEffect(() => {
    if (authLoading) return;

    const fetchCompanies = async () => {
      setIsLoadingCompanies(true);
      try {
        const fetchedCompanies = await companyService.find();
        const mapped = (fetchedCompanies || []).map((c: any) => ({
          id: String(c._id),
          name: c.name as string,
        })).filter((c) => !!c.name);
        setCompanies(mapped);
      } catch (err: any) {
        console.error("Error fetching companies:", err);
        const errorMessage = handleError(err, "StoreSetup");
        feedback.error(`Failed to load companies: ${errorMessage}`);
      } finally {
        setIsLoadingCompanies(false);
      }
    };

    fetchCompanies();
  }, [authLoading]);

  // Address autocomplete - debounced fetch when user types in address
  useEffect(() => {
    if (suppressAddressAutocompleteRef.current) {
      suppressAddressAutocompleteRef.current = false;
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      setIsLoadingAddressSuggestions(false);
      return;
    }

    const query = (formData.addressLine1 || "").trim();
    if (query.length < 3) {
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      return;
    }

    let cancelled = false;
    const timeout = setTimeout(async () => {
      setIsLoadingAddressSuggestions(true);
      try {
        const results = await locationService.searchOnce(query);
        if (!cancelled) {
          setAddressSuggestions(results);
          setShowAddressSuggestions(true);
        }
      } catch (err) {
        if (!cancelled) setAddressSuggestions([]);
      } finally {
        if (!cancelled) setIsLoadingAddressSuggestions(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [formData.addressLine1]);

  const handleSelectAddressSuggestion = useCallback(async (suggestion: { placeId: string; description: string }) => {
    setShowAddressSuggestions(false);
    setAddressSuggestions([]);
    suppressAddressAutocompleteRef.current = true;
    try {
      const details = await locationService.fetchPlaceDetailsOnce(suggestion.placeId) as { formattedAddress?: string; lat?: number; lng?: number } | undefined;
      if (details?.lat == null || details?.lng == null) return;
      const lat = Number(details.lat);
      const lng = Number(details.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const addressData = await reverseGeocodeStructured(lat, lng);
      const formattedAddr = details?.formattedAddress?.trim();

      let addressLine1 = formattedAddr || suggestion.description;
      let city = addressData?.city ?? "";
      let state = addressData?.region ?? "";
      let zipCode = addressData?.postalCode ?? "";

      if (!city || !state || !zipCode) {
        const parts = formattedAddr ? formattedAddr.split(",").map((s) => s.trim()).filter(Boolean) : [];
        if (parts.length >= 3 && !city) city = parts[parts.length - 3] ?? "";
        if (parts.length >= 2 && !state) {
          const stateZip = parts[parts.length - 2] ?? "";
          state = stateZip.replace(/\d{5,6}/, "").trim() || stateZip;
        }
        if (parts.length >= 2 && !zipCode) {
          const stateZip = parts[parts.length - 2] ?? "";
          const zipMatch = stateZip.match(/\d{5,6}/);
          if (zipMatch) zipCode = zipMatch[0];
        }
      }

      setFormData((prev) => ({
        ...prev,
        addressLine1,
        city,
        state,
        zipCode,
        latitude: String(lat),
        longitude: String(lng),
      }));
    } catch (err) {
      console.error("Error selecting address suggestion:", err);
      feedback.error("Failed to load address details");
    }
  }, [feedback]);

  const updateField = useCallback((field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear validation error for this field when user starts typing
    if (validationErrors[field as keyof ValidationErrors]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field as keyof ValidationErrors];
        return newErrors;
      });
    }
  }, [validationErrors]);

  const toggleCategory = useCallback((cat: string) => {
    setFormData((prev) => {
      const next = prev.categories?.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...(prev.categories || []), cat];
      return { ...prev, categories: next };
    });
  }, []);

  const setStoreHoursType = useCallback((type: StoreHoursType) => {
    setFormData((prev) => {
      if (type === "24x7") {
        return {
          ...prev,
          storeHoursType: "24x7",
          openingHours: WEEK_DAYS.map((day) => ({ day, is24hr: true })),
        };
      }
      return { ...prev, storeHoursType: "byDay" };
    });
  }, []);

  const updateOpeningHoursDay = useCallback((day: string, update: Partial<OpeningHoursEntry>) => {
    setFormData((prev) => ({
      ...prev,
      openingHours: prev.openingHours.map((e) => {
        if (e.day !== day) return e;
        const next = { ...e, ...update };
        if (update.is24hr === true) {
          next.isClosed = false;
          next.open = undefined;
          next.close = undefined;
        } else if (update.isClosed === true) {
          next.is24hr = false;
          next.open = undefined;
          next.close = undefined;
        }
        return next;
      }),
    }));
  }, []);

  const openTimePicker = useCallback((
    day: string,
    field: "open" | "close",
    context: "wizard" | "modal",
    currentHHmm: string | undefined
  ) => {
    setTimePickerTempDate(parseHHmmToDate(currentHHmm || (field === "open" ? "09:00" : "18:00")));
    setTimePickerFor({ day, field, context });
  }, []);

  const onTimePickerChange = useCallback((
    event: DateTimePickerEvent,
    selected?: Date
  ) => {
    if (Platform.OS === "android") {
      const target = timePickerFor;
      setTimePickerFor(null);
      if (event.type === "dismissed" || !selected || !target) return;
      applyTimePickerSelectionBase(selected, target);
    } else {
      if (selected) setTimePickerTempDate(selected);
    }
  }, [timePickerFor]);

  const confirmIosTimePicker = useCallback(() => {
    if (timePickerFor) {
      applyTimePickerSelectionBase(timePickerTempDate, timePickerFor);
    }
  }, [timePickerTempDate, timePickerFor]);

  const validateStep1 = useCallback((): boolean => {
    const errors: ValidationErrors = {};

    if (!formData.storeName.trim()) {
      errors.storeName = "Please enter your store name";
    }
    if (!formData.companyId) {
      errors.companyId = "Please select a company";
    }

    setValidationErrors((prev) => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  }, [formData.storeName, formData.companyId]);

  const validateStep2 = useCallback((): boolean => {
    const errors: ValidationErrors = {};

    if (!formData.addressLine1.trim()) {
      errors.addressLine1 = "Please enter address line 1";
    }
    if (!formData.city.trim()) {
      errors.city = "Please enter city";
    }
    if (!formData.state.trim()) {
      errors.state = "Please select state";
    }
    if (!formData.zipCode.trim()) {
      errors.zipCode = "Please enter zip code";
    } else {
      // Accept multiple formats: India 6-digit, US 5-digit or ZIP+4 (12345-6789), and 4–10 digits for other countries
      const trimmed = formData.zipCode.trim();
      const validZip =
        /^\d{6}$/.test(trimmed) || // India
        /^\d{5}(-\d{4})?$/.test(trimmed) || // US: 12345 or 12345-6789
        /^\d{4,10}$/.test(trimmed); // Other numeric postal codes (e.g. Canada, many others)
      if (!validZip) {
        errors.zipCode = "Please enter a valid zip or postal code";
      }
    }

    setValidationErrors((prev) => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  }, [formData]);

  const handleFileUpload = async (type: "photo" | "gst" | "license") => {
    // Set uploading flag to prevent navigation
    isUploading.current = true;
    setUploadingType(type); // Set which upload type is active

    try {
      // Save current state before opening picker (in case component unmounts)
      await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
      await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());

      if (type === "photo") {
        // Pick and upload photo (DocumentPicker for gallery so it works on Android & iOS)
        const file = await pickPhotoForStore();
        if (!file) {
          // User cancelled - don't do anything, just return
          setUploadingType(null);
          isUploading.current = false;
          return;
        }

        // Validate file size
        if (!validateFileSize(file, 5)) {
          setUploadingType(null);
          isUploading.current = false;
          return;
        }

        // Show uploading state
        setUploadProgress(10);

        // Upload to server
        const uploadedMedia = await uploadService.uploadFile(file);

        setUploadProgress(100);

        // Add to photos array - use functional update to ensure we have latest state
        setFormData((prev) => {
          const updated = {
            ...prev,
            storePhotos: [...prev.storePhotos, uploadedMedia],
          };
          // Immediately save to storage
          AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(updated)).catch(console.error);
          return updated;
        });

        // Reset progress after a delay
        setTimeout(() => {
          setUploadProgress(0);
          setUploadingType(null);
          isUploading.current = false; // Clear upload flag
        }, 500);
      } else if (type === "gst" || type === "license") {
        // Pick and upload document
        // Save state again right before opening document picker (extra safety)
        await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
        await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());

        const file = await pickDocumentOnly();
        if (!file) {
          // User cancelled - don't do anything, just return
          // Ensure state is still saved
          await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
          await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());
          setUploadingType(null);
          isUploading.current = false; // Clear upload flag on cancel
          return;
        }

        // Validate file size (10MB for documents)
        if (!validateFileSize(file, 10)) {
          // Ensure state is saved even if validation fails
          await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
          await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());
          setUploadingType(null);
          isUploading.current = false; // Clear upload flag on validation failure
          return;
        }

        // Show uploading state
        setUploadProgress(10);

        // Save state before upload starts
        await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
        await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());

        // Upload to server
        const uploadedMedia = await uploadService.uploadFile(file);

        setUploadProgress(100);

        // Update document field - use functional update to ensure we have latest state
        setFormData((prev) => {
          const updated = {
            ...prev,
            [type === "gst" ? "gstDocument" : "licenseDocument"]: uploadedMedia,
          };
          // Immediately save to storage
          AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(updated))
            .then(() => {
              console.log(`[StoreSetup] ${type} document saved to storage successfully`);
            })
            .catch((err) => {
              console.error(`[StoreSetup] Error saving ${type} document to storage:`, err);
            });
          return updated;
        });

        // Also save step immediately
        AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString())
          .catch((err) => {
            console.error(`[StoreSetup] Error saving step:`, err);
          });

        // Reset progress after a delay
        setTimeout(() => {
          setUploadProgress(0);
          setUploadingType(null);
          isUploading.current = false; // Clear upload flag
        }, 500);
      }
    } catch (err: any) {
      const errorMessage = handleError(err, 'StoreSetup');
      feedback.error(errorMessage);
      setUploadProgress(0);
      setUploadingType(null);
      isUploading.current = false; // Clear upload flag on error
      // Don't navigate away on error - stay on the same screen
      // Ensure state is saved even on error
      try {
        await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
        await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());
      } catch (saveErr) {
        console.error("Error saving state after upload error:", saveErr);
      }
    }
  };

  const handleRemovePhoto = async (photoUrl: string) => {
    try {
      // Delete from server (GCS)
      await uploadService.delete(photoUrl);

      // Remove from local state
      updateField(
        "storePhotos",
        formData.storePhotos.filter((p) => p.url !== photoUrl)
      );
    } catch (err: any) {
      console.error("Delete photo error:", err);
      Alert.alert("Error", "Failed to delete photo");
    }
  };

  const handleRemoveDocument = async (type: "gst" | "license") => {
    try {
      const doc = type === "gst" ? formData.gstDocument : formData.licenseDocument;
      if (!doc) return;

      // Delete from server (GCS)
      await uploadService.delete(doc.url);

      // Remove from local state
      if (type === "gst") {
        updateField("gstDocument", null);
      } else {
        updateField("licenseDocument", null);
      }
    } catch (err: any) {
      console.error("Delete document error:", err);
      Alert.alert("Error", "Failed to delete document");
    }
  };

  const nextStep = () => {
    // Validate Step 1 before proceeding
    if (currentStep === 1 && !validateStep1()) {
      return;
    }
    // Validate Step 2 before proceeding
    if (currentStep === 2 && !validateStep2()) {
      return;
    }

    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
      // Always reset to top when moving to the next step.
      requestAnimationFrame(() => {
        stepScrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    }
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleOpenLocationPicker = async () => {
    // Set flag to prevent navigation
    isLocationPickerOpen.current = true;

    // Save current state before opening picker (in case component unmounts)
    try {
      await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData));
      await AsyncStorage.setItem(STORE_SETUP_STEP_KEY, currentStep.toString());
    } catch (err) {
      console.error('Error saving form data before opening location picker:', err);
    }

    setShowLocationPicker(true);
  };

  const handleLocationSelect = async (latitude: number, longitude: number, address?: string) => {
    const addressData = await reverseGeocodeStructured(latitude, longitude);
    let addressLine1 = "";
    let city = "";
    let state = "";
    let zipCode = "";

    if (addressData) {
      if (addressData.street || addressData.streetNumber) {
        addressLine1 = [addressData.streetNumber, addressData.street].filter(Boolean).join(" ");
      }
      if (!addressLine1 && addressData.fullAddress) {
        const parts = addressData.fullAddress.split(",").map((s) => s.trim());
        addressLine1 = parts[0] || "";
      }
      city = addressData.city ?? "";
      state = addressData.region ?? "";
      zipCode = addressData.postalCode ?? "";
    }
    if (!addressLine1 && address) {
      addressLine1 = address;
    }

    const updated: FormData = {
      ...formData,
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      ...(addressLine1 && { addressLine1 }),
      ...(city && { city }),
      ...(state && { state }),
      ...(zipCode && { zipCode }),
    };

    suppressAddressAutocompleteRef.current = true;
    setFormData(updated);
    setAddressSuggestions([]);
    setShowAddressSuggestions(false);
    setValidationErrors((prev) => {
      const next = { ...prev };
      if (addressLine1) delete next.addressLine1;
      if (city) delete next.city;
      if (state) delete next.state;
      if (zipCode) delete next.zipCode;
      return next;
    });
    try {
      await AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Error saving form data after location select:", err);
    }
    setShowLocationPicker(false);
    isLocationPickerOpen.current = false;
  };

  const handleUseCurrentLocation = async () => {
    setIsGettingLocation(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        const addressData = await reverseGeocodeStructured(location.latitude, location.longitude);
        let addressLine1 = "";
        let city = "";
        let state = "";
        let zipCode = "";

        if (addressData) {
          if (addressData.street || addressData.streetNumber) {
            addressLine1 = [addressData.streetNumber, addressData.street].filter(Boolean).join(" ");
          }
          if (!addressLine1 && addressData.fullAddress) {
            const parts = addressData.fullAddress.split(",").map((s) => s.trim());
            addressLine1 = parts[0] || "";
          }
          city = addressData.city ?? "";
          state = addressData.region ?? "";
          zipCode = addressData.postalCode ?? "";
        }
        if (!addressLine1) {
          const fallbackAddr = await reverseGeocode(location.latitude, location.longitude);
          if (fallbackAddr) addressLine1 = fallbackAddr;
        }

        suppressAddressAutocompleteRef.current = true;
        setFormData((prev) => ({
          ...prev,
          latitude: location.latitude.toString(),
          longitude: location.longitude.toString(),
          ...(addressLine1 && { addressLine1 }),
          ...(city && { city }),
          ...(state && { state }),
          ...(zipCode && { zipCode }),
        }));
        setAddressSuggestions([]);
        setShowAddressSuggestions(false);
        setValidationErrors((prev) => {
          const next = { ...prev };
          if (addressLine1) delete next.addressLine1;
          if (city) delete next.city;
          if (state) delete next.state;
          if (zipCode) delete next.zipCode;
          return next;
        });
      }
    } catch (error) {
      const errorMessage = handleError(error, "StoreSetup");
      feedback.error(errorMessage);
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleSubmit = async () => {
    // Check if user is authenticated
    if (!user || !user._id) {
      feedback.error("Please log in to create a store");
      return;
    }

    // If store already exists and we're not in edit mode, prevent duplicate setup
    if (existingStore && !isEditingExistingStore) {
      feedback.error("You already have a store set up");
      return;
    }

    // Validate required fields
    if (!formData.storeName) {
      feedback.error("Store name is required");
      return;
    }
    if (!formData.categories?.length) {
      feedback.error("Select at least one category");
      return;
    }
    const hasGasStation = formData.categories.some(isGasStationCategory);
    if (hasGasStation) {
      const toNum = (s: string) => {
        const t = (s ?? "").trim();
        if (!t) return null;
        const n = parseFloat(t);
        return !isNaN(n) && n >= 0 ? n : null;
      };
      const regularCash = toNum(formData.gasStationPriceRegularCash);
      const regularCredit = toNum(formData.gasStationPriceRegularCredit);
      const midgradeCash = toNum(formData.gasStationPriceMidgradeCash);
      const midgradeCredit = toNum(formData.gasStationPriceMidgradeCredit);
      const dieselCash = toNum(formData.gasStationPriceDieselCash);
      const dieselCredit = toNum(formData.gasStationPriceDieselCredit);
      const hasAny = [regularCash, regularCredit, midgradeCash, midgradeCredit, dieselCash, dieselCredit].some((v) => v != null);
      if (!hasAny) {
        feedback.error("Enter at least one fuel price (e.g. Regular cash or Diesel credit) when Gas Station is selected");
        return;
      }
    }
    // company selection is already validated in step 1
    if (!validateStep2()) {
      feedback.error("Please fill in all required address fields");
      return;
    }

    setIsLoading(true);

    try {
      // Combine address fields for backward compatibility
      const fullAddress = [
        formData.addressLine1,
        formData.addressLine2,
        formData.city,
        formData.state
      ].filter(Boolean).join(", ");

      // Map form data to API format - send structured fields for pre-fill on Manage Store
      const location: any = {
        address: fullAddress,
        addressLine1: formData.addressLine1?.trim() || undefined,
        addressLine2: formData.addressLine2?.trim() || undefined,
        city: formData.city?.trim() || undefined,
        state: formData.state?.trim() || undefined,
        zip: formData.zipCode?.trim() || undefined,
      };

      // Add geo coordinates if available
      if (formData.latitude && formData.longitude) {
        const lat = parseFloat(formData.latitude);
        const lng = parseFloat(formData.longitude);
        if (!isNaN(lat) && !isNaN(lng)) {
          location.geo = {
            type: "Point",
            coordinates: [lng, lat], // MongoDB uses [longitude, latitude]
          };
        }
      }

      // Prepare metadata with license document info
      // Note: Backend expects Map<string, string>, but plain object will be converted
      const metadata: Record<string, string> = {};
      if (formData.licenseDocument) {
        metadata.licenseDocument = formData.licenseDocument.originalName;
      }
      // Mark when this payload comes from an edit so admins can see context
      if (isEditingExistingStore && existingStore?._id) {
        metadata.lastEditedFromApp = "cart-sync";
        metadata.lastEditSource = "owner";
      }

      // Prepare photos array - use URLs directly
      const photos: string[] = formData.storePhotos.map((photo) => photo.url);

      const hasGasStation = formData.categories.some(isGasStationCategory);
      const toNum = (s: string) => {
        const t = (s ?? "").trim();
        if (!t) return null;
        const n = parseFloat(t);
        return !isNaN(n) && n >= 0 ? n : null;
      };
      const regularCash = hasGasStation ? toNum(formData.gasStationPriceRegularCash) : null;
      const regularCredit = hasGasStation ? toNum(formData.gasStationPriceRegularCredit) : null;
      const midgradeCash = hasGasStation ? toNum(formData.gasStationPriceMidgradeCash) : null;
      const midgradeCredit = hasGasStation ? toNum(formData.gasStationPriceMidgradeCredit) : null;
      const dieselCash = hasGasStation ? toNum(formData.gasStationPriceDieselCash) : null;
      const dieselCredit = hasGasStation ? toNum(formData.gasStationPriceDieselCredit) : null;
      const gasStationPriceNum = regularCash ?? regularCredit ?? midgradeCash ?? midgradeCredit ?? dieselCash ?? dieselCredit ?? undefined;

      // Prepare store data matching the model schema
      const storeData = {
        ownerId: user._id, // Use authenticated user's ID
        name: formData.storeName,
        categories: formData.categories,
        ...(hasGasStation && gasStationPriceNum != null
          ? {
            gasStationPrice: gasStationPriceNum,
            gasStationPriceUnit: formData.gasStationPriceUnit,
            ...(regularCash != null && { gasStationPriceRegularCash: regularCash }),
            ...(regularCredit != null && { gasStationPriceRegularCredit: regularCredit }),
            ...(midgradeCash != null && { gasStationPriceMidgradeCash: midgradeCash }),
            ...(midgradeCredit != null && { gasStationPriceMidgradeCredit: midgradeCredit }),
            ...(dieselCash != null && { gasStationPriceDieselCash: dieselCash }),
            ...(dieselCredit != null && { gasStationPriceDieselCredit: dieselCredit }),
          }
          : {}),
        companyId: formData.companyId || undefined,
        openingHours: (formData.openingHours || []).length > 0 ? formData.openingHours : undefined,
        location: Object.keys(location).length > 0 ? location : undefined,
        photos: photos.length > 0 ? photos : undefined, // Send undefined if empty (backend will default to [])
        gstDocument: formData.gstDocument?.url || undefined, // Use uploaded document URL
        licenseDocument: formData.licenseDocument?.url || undefined, // Use uploaded license document URL
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      };

      if (isEditingExistingStore && existingStore?._id) {
        // When editing an existing store, update it and send for re‑review
        await storeService.update(existingStore._id, storeData as any);

        // Clear saved form data after successful submission
        await AsyncStorage.removeItem(STORE_SETUP_STORAGE_KEY);
        await AsyncStorage.removeItem(STORE_SETUP_STEP_KEY);

        // Refresh auth info to get the updated store
        await refreshAuthInfo();

        setIsEditingExistingStore(false);
        setIsSubmitted(true);
        feedback.success("Your changes have been submitted for admin review.");
      } else {
        // Call the API to create a new store
        const createdStore = await storeService.add(storeData);

        console.log("Store created successfully:", createdStore);

        // Clear saved form data after successful submission
        await AsyncStorage.removeItem(STORE_SETUP_STORAGE_KEY);
        await AsyncStorage.removeItem(STORE_SETUP_STEP_KEY);

        // Refresh auth info to get the newly created store
        await refreshAuthInfo();

        setIsSubmitted(true);
      }
    } catch (err: any) {
      const errorMessage = handleError(err, 'StoreSetup');
      feedback.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const ProgressBar = () => (
    <View style={styles.progressWrapper}>
      <View style={styles.progressRow}>
        {[1, 2, 3, 4].map((step) => (
          <View key={step} style={styles.progressStep}>
            <View
              style={[
                styles.progressCircle,
                currentStep >= step && styles.progressCircleActive,
              ]}
            >
              {currentStep > step ? (
                <CheckCircle size={18} color="#fff" strokeWidth={2.5} />
              ) : (
                <Text
                  style={[
                    styles.progressDigit,
                    currentStep >= step
                      ? styles.progressDigitOnActive
                      : styles.progressDigitOnInactive,
                  ]}
                >
                  {step}
                </Text>
              )}
            </View>
            {step < 4 && (
              <View
                style={[
                  styles.progressLine,
                  currentStep > step && styles.progressLineActive,
                ]}
              />
            )}
          </View>
        ))}
      </View>
    </View>
  );

  const Step1 = useMemo(() => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Store size={32} color="#166534" />
        </View>
        <Text style={styles.stepTitle}>Store Information</Text>
        <Text style={styles.stepSubtitle}>Tell us about your store</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Name *</Text>
        <View style={[
          styles.inputWrapper,
          validationErrors.storeName && styles.inputError
        ]}>
          <TextInput
            style={[styles.input, styles.inputInWrapper]}
            placeholder="Enter your store name"
            value={formData.storeName}
            onChangeText={(text) => updateField("storeName", text)}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            blurOnSubmit={false}
            returnKeyType="next"
          />
          {validationErrors.storeName && (
            <View style={styles.errorIconContainer}>
              <AlertTriangle size={16} color="#EF4444" />
            </View>
          )}
        </View>
        {validationErrors.storeName && (
          <Text style={styles.errorText}>{validationErrors.storeName}</Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Categories *</Text>
        <Text style={styles.categoryHint}>Select one or more categories for your store</Text>
        {isLoadingCategories ? (
          <View style={styles.categoryLoadingContainer}>
            <ActivityIndicator size="small" color="#166534" />
            <Text style={styles.categoryLoadingText}>Loading categories...</Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
          >
            {categories.map((cat) => {
              const isSelected = formData.categories?.includes(cat);
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryChip,
                    isSelected && styles.categoryChipActive,
                  ]}
                  onPress={() => toggleCategory(cat)}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      isSelected && styles.categoryTextActive,
                    ]}
                  >
                    {cat.replace(/_/g, ' ')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {formData.categories?.some(isGasStationCategory) && (
        <View style={styles.inputGroup}>
          <View style={(styles as any).gasPriceSectionCard}>
            {/* Section header */}
            <View style={(styles as any).gasPriceSectionHeaderRow}>
              <View style={(styles as any).gasPriceSectionIconBadge}>
                <Text style={(styles as any).gasPriceSectionIconEmoji}>⛽</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={(styles as any).gasPriceSectionTitle}>
                  Fuel Prices <Text style={styles.required}>*</Text>
                </Text>
                <Text style={(styles as any).gasPriceSectionSubtitle}>
                  At least one price required
                </Text>
              </View>
            </View>

            {/* Fuel grade cards */}
            <View style={(styles as any).gasPriceGradesContainer}>
              {(
                [
                  {
                    label: "Regular", octane: "87",
                    cashField: "gasStationPriceRegularCash" as keyof FormData,
                    creditField: "gasStationPriceRegularCredit" as keyof FormData,
                  },
                  {
                    label: "Midgrade", octane: "89",
                    cashField: "gasStationPriceMidgradeCash" as keyof FormData,
                    creditField: "gasStationPriceMidgradeCredit" as keyof FormData,
                  },
                  {
                    label: "Diesel", octane: "",
                    cashField: "gasStationPriceDieselCash" as keyof FormData,
                    creditField: "gasStationPriceDieselCredit" as keyof FormData,
                  },
                ] as const
              ).map(({ label, octane, cashField, creditField }) => (
                <View key={label} style={(styles as any).gasPriceGradeCard}>
                  {/* Grade label row */}
                  <View style={(styles as any).gasPriceGradeHeader}>
                    <Text style={(styles as any).gasPriceGradeLabel}>{label}</Text>
                    {octane ? (
                      <View style={(styles as any).gasPriceOctaneBadge}>
                        <Text style={(styles as any).gasPriceOctaneText}>{octane} oct</Text>
                      </View>
                    ) : null}
                  </View>
                  {/* Cash / Credit inputs */}
                  <View style={(styles as any).gasPriceGradeInputRow}>
                    {/* Cash */}
                    <View style={(styles as any).gasPriceGradeInputCell}>
                      <Text style={(styles as any).gasPriceGradeCellLabel}>CASH</Text>
                      <View style={(styles as any).gasPriceGradeInputWrapper}>
                        <Text style={(styles as any).gasPriceGradeCurrency}>$</Text>
                        <TextInput
                          style={(styles as any).gasPriceGradeInput}
                          placeholder="0.00"
                          placeholderTextColor="#D1D5DB"
                          keyboardType="number-pad"
                          value={formData[cashField] as string}
                          onChangeText={(text) => updateGasPriceRaw(cashField, text)}
                          blurOnSubmit={false}
                          autoCorrect={false}
                          maxLength={4}
                        />
                        <Text style={(styles as any).gasPriceGradeTrailingNine}>⁹</Text>
                      </View>
                    </View>
                    {/* Divider */}
                    <View style={(styles as any).gasPriceGradeDivider} />
                    {/* Credit */}
                    <View style={(styles as any).gasPriceGradeInputCell}>
                      <Text style={(styles as any).gasPriceGradeCellLabel}>CREDIT</Text>
                      <View style={(styles as any).gasPriceGradeInputWrapper}>
                        <Text style={(styles as any).gasPriceGradeCurrency}>$</Text>
                        <TextInput
                          style={(styles as any).gasPriceGradeInput}
                          placeholder="0.00"
                          placeholderTextColor="#D1D5DB"
                          keyboardType="number-pad"
                          value={formData[creditField] as string}
                          onChangeText={(text) => updateGasPriceRaw(creditField, text)}
                          blurOnSubmit={false}
                          autoCorrect={false}
                          maxLength={4}
                        />
                        <Text style={(styles as any).gasPriceGradeTrailingNine}>⁹</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Company *</Text>
        {isLoadingCompanies ? (
          <View style={styles.categoryLoadingContainer}>
            <ActivityIndicator size="small" color="#166534" />
            <Text style={styles.categoryLoadingText}>Loading companies...</Text>
          </View>
        ) : (
          <Dropdown
            data={companies}
            labelField="name"
            valueField="id"
            placeholder="Search or select company"
            searchPlaceholder="Search company"
            searchPlaceholderTextColor="#9CA3AF"
            value={formData.companyId ? companies.find((c) => c.id === formData.companyId) ?? null : null}
            onChange={(item) => updateField("companyId", item?.id ?? null)}
            search
            dropdownPosition="bottom"
            style={[
              styles.companyDropdownTrigger,
              validationErrors.companyId && styles.inputError,
            ]}
            placeholderStyle={styles.companyDropdownTriggerPlaceholder}
            selectedTextStyle={styles.companyDropdownTriggerText}
            inputSearchStyle={styles.companyDropdownInputSearch}
            containerStyle={styles.companyDropdownPanel}
            itemContainerStyle={styles.companyDropdownOption}
            itemTextStyle={styles.companyDropdownOptionText}
            activeColor="#ECFDF5"
            iconColor="#6B7280"
            maxHeight={240}
            renderRightIcon={(visible) => (
              <ChevronDown size={20} color={visible ? "#166534" : "#6B7280"} />
            )}
            renderInputSearch={(onSearch) => (
              <TextInput
                style={[styles.companyDropdownInputSearch, { color: "#111827" }]}
                placeholder="Search company"
                placeholderTextColor="#9CA3AF"
                onChangeText={onSearch}
                autoCorrect={false}
              />
            )}
            renderItem={(item) => (
              <Text style={styles.companyDropdownOptionText} numberOfLines={1}>
                {item.name}
              </Text>
            )}
          />
        )}
        {validationErrors.companyId && (
          <Text style={styles.errorText}>{validationErrors.companyId}</Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Hours</Text>

        {/* Segmented type toggle */}
        <View style={styles.storeHoursSegmented}>
          <TouchableOpacity
            style={[styles.storeHoursSegmentChip, formData.storeHoursType === "24x7" && styles.storeHoursSegmentChipActive]}
            onPress={() => setStoreHoursType("24x7")}
          >
            <Clock size={14} color={formData.storeHoursType === "24x7" ? "#166534" : "#6B7280"} />
            <Text style={[styles.storeHoursSegmentText, formData.storeHoursType === "24x7" && styles.storeHoursSegmentTextActive]}>
              24/7 Open
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.storeHoursSegmentChip, formData.storeHoursType === "byDay" && styles.storeHoursSegmentChipActive]}
            onPress={() => setStoreHoursType("byDay")}
          >
            <Text style={[styles.storeHoursSegmentText, formData.storeHoursType === "byDay" && styles.storeHoursSegmentTextActive]}>
              By Day
            </Text>
          </TouchableOpacity>
        </View>

        {/* 24x7 confirmation banner */}
        {formData.storeHoursType === "24x7" && (
          <View style={styles.storeHours24x7Banner}>
            <View style={styles.storeHours24x7IconWrap}>
              <Check size={13} color="#166534" strokeWidth={3} />
            </View>
            <Text style={styles.storeHours24x7BannerText}>Open 24 hours, every day of the week</Text>
          </View>
        )}

        {/* By-day schedule */}
        {formData.storeHoursType === "byDay" && (
          <View style={styles.storeHoursCard}>
            {formData.openingHours.map((entry, index) => {
              const isClosed = entry.isClosed === true;
              const dayLabel = entry.day.charAt(0).toUpperCase() + entry.day.slice(1, 3);
              const isLast = index === formData.openingHours.length - 1;
              return (
                <View key={entry.day} style={[styles.storeHoursRow, isLast && styles.storeHoursRowLast]}>
                  {/* Day abbreviation */}
                  <Text style={styles.storeHoursDay}>{dayLabel}</Text>

                  {/* Closed / Open toggle */}
                  <View style={styles.storeHoursStatusToggle}>
                    <TouchableOpacity
                      style={[styles.storeHoursStatusChip, isClosed && styles.storeHoursStatusChipClosed]}
                      onPress={() => updateOpeningHoursDay(entry.day, { isClosed: true })}
                    >
                      <Text style={[styles.storeHoursStatusText, isClosed && styles.storeHoursStatusTextClosed]}>Closed</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.storeHoursStatusChip, !isClosed && styles.storeHoursStatusChipOpen]}
                      onPress={() => updateOpeningHoursDay(entry.day, { isClosed: false, is24hr: false, open: entry.open || "09:00", close: entry.close || "18:00" })}
                    >
                      <Text style={[styles.storeHoursStatusText, !isClosed && styles.storeHoursStatusTextOpen]}>Open</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Time pickers */}
                  {!isClosed ? (
                    <View style={styles.storeHoursTimePills}>
                      <TouchableOpacity
                        style={styles.storeHoursTimePill}
                        onPress={() => openTimePicker(entry.day, "open", "wizard", entry.open)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.storeHoursTimePillText, !entry.open && styles.storeHoursTimePlaceholder]}>
                          {entry.open ? formatTime24to12(entry.open) : "9:00 am"}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.storeHoursTimeDash}>–</Text>
                      <TouchableOpacity
                        style={styles.storeHoursTimePill}
                        onPress={() => openTimePicker(entry.day, "close", "wizard", entry.close)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.storeHoursTimePillText, !entry.close && styles.storeHoursTimePlaceholder]}>
                          {entry.close ? formatTime24to12(entry.close) : "6:00 pm"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.storeHoursTimePills} />
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  ), [formData.storeName, formData.categories, formData.companyId, formData.gasStationPriceUnit, formData.gasStationPriceRegularCash, formData.gasStationPriceRegularCredit, formData.gasStationPriceMidgradeCash, formData.gasStationPriceMidgradeCredit, formData.gasStationPriceDieselCash, formData.gasStationPriceDieselCredit, formData.storeHoursType, formData.openingHours, updateField, toggleCategory, setStoreHoursType, updateOpeningHoursDay, openTimePicker, categories, isLoadingCategories, validationErrors.storeName, validationErrors.companyId, companies, isLoadingCompanies]);

  const Step2 = useMemo(() => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <MapPin size={32} color="#166534" />
        </View>
        <Text style={styles.stepTitle}>Address Location Details</Text>
        <Text style={styles.stepSubtitle}>Where is your store located?</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Address *</Text>
        <View style={[
          styles.inputWrapper,
          validationErrors.addressLine1 && styles.inputError
        ]}>
          <TextInput
            style={[styles.input, styles.inputInWrapper]}
            placeholder="Start typing address for suggestions"
            value={formData.addressLine1}
            onChangeText={(text) => updateField("addressLine1", text)}
            onFocus={() => addressSuggestions.length > 0 && setShowAddressSuggestions(true)}
            onBlur={() => setTimeout(() => setShowAddressSuggestions(false), 200)}
            onSubmitEditing={() => {
              setShowAddressSuggestions(false);
              Keyboard.dismiss();
            }}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            blurOnSubmit={false}
            returnKeyType="next"
          />
          {validationErrors.addressLine1 && (
            <View style={styles.errorIconContainer}>
              <AlertTriangle size={16} color="#EF4444" />
            </View>
          )}
        </View>
        {showAddressSuggestions && (addressSuggestions.length > 0 || isLoadingAddressSuggestions) && (
          <View style={styles.addressSuggestionsPanel}>
            <ScrollView
              style={{ maxHeight: 200 }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
            >
              {isLoadingAddressSuggestions && addressSuggestions.length === 0 ? (
                <View style={styles.addressSuggestionItem}>
                  <ActivityIndicator size="small" color="#166534" />
                  <Text style={styles.addressSuggestionText}>Searching...</Text>
                </View>
              ) : (
                addressSuggestions.map((s, index) => (
                  <TouchableOpacity
                    key={`${s.placeId}-${index}`}
                    style={styles.addressSuggestionItem}
                    onPress={() => handleSelectAddressSuggestion(s)}
                    activeOpacity={0.7}
                  >
                    <MapPin size={16} color="#6B7280" style={{ marginRight: 10 }} />
                    <Text style={styles.addressSuggestionText} numberOfLines={2}>
                      {s.description}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        )}
        {validationErrors.addressLine1 && (
          <Text style={styles.errorText}>{validationErrors.addressLine1}</Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <TextInput
          style={styles.input}
          placeholder="C/O, Apartment, Floor"
          value={formData.addressLine2}
          onChangeText={(text) => updateField("addressLine2", text)}
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
          blurOnSubmit={false}
          returnKeyType="next"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>City *</Text>
        <View style={[
          styles.inputWrapper,
          validationErrors.city && styles.inputError
        ]}>
          <TextInput
            style={[styles.input, styles.inputInWrapper]}
            placeholder="Enter city"
            value={formData.city}
            onChangeText={(text) => updateField("city", text)}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            blurOnSubmit={false}
            returnKeyType="next"
          />
          {validationErrors.city && (
            <View style={styles.errorIconContainer}>
              <AlertTriangle size={16} color="#EF4444" />
            </View>
          )}
        </View>
        {validationErrors.city && (
          <Text style={styles.errorText}>{validationErrors.city}</Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>State *</Text>
        <View style={[
          styles.inputWrapper,
          validationErrors.state && styles.inputError
        ]}>
          <TextInput
            style={[styles.input, styles.inputInWrapper]}
            placeholder="Enter state"
            value={formData.state}
            onChangeText={(text) => updateField("state", text)}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            blurOnSubmit={false}
            returnKeyType="next"
            editable={true}
          />
          {validationErrors.state && (
            <View style={styles.errorIconContainer}>
              <AlertTriangle size={16} color="#EF4444" />
            </View>
          )}
        </View>
        {validationErrors.state && (
          <Text style={styles.errorText}>{validationErrors.state}</Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Zip Code *</Text>
        <View style={[
          styles.inputWrapper,
          validationErrors.zipCode && styles.inputError
        ]}>
          <TextInput
            style={[styles.input, styles.inputInWrapper]}
            placeholder="Enter zip code"
            value={formData.zipCode}
            onChangeText={(text) => updateField("zipCode", text)}
            keyboardType="numeric"
            placeholderTextColor="#9CA3AF"
            blurOnSubmit={false}
            returnKeyType="next"
          />
          {validationErrors.zipCode && (
            <View style={styles.errorIconContainer}>
              <AlertTriangle size={16} color="#EF4444" />
            </View>
          )}
        </View>
        {validationErrors.zipCode && (
          <Text style={styles.errorText}>{validationErrors.zipCode}</Text>
        )}
      </View>

      <View style={styles.mapContainer}>
        <TouchableOpacity
          style={styles.mapPlaceholder}
          onPress={handleOpenLocationPicker}
          disabled={isGettingLocation}
          activeOpacity={1}
        >
          <MapView
            style={styles.embeddedMap}
            provider={Platform.OS === "android" ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
            initialRegion={{
              latitude: formData.latitude ? parseFloat(formData.latitude) : 39.8283,
              longitude: formData.longitude ? parseFloat(formData.longitude) : -98.5795,
              latitudeDelta: 0.015,
              longitudeDelta: 0.0121,
            }}
            scrollEnabled={false}
            zoomEnabled={false}
            pitchEnabled={false}
            rotateEnabled={false}
            pointerEvents="none"
          >
            {formData.latitude && formData.longitude && (
              <Marker
                coordinate={{
                  latitude: parseFloat(formData.latitude),
                  longitude: parseFloat(formData.longitude),
                }}
              >
                <View style={{ alignItems: "center", justifyContent: "center" }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: "#166534",
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 2,
                      borderColor: "#FFFFFF",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.25,
                      shadowRadius: 3,
                      elevation: 4,
                    }}
                  >
                    <MapPin size={20} color="#FFFFFF" fill="#FFFFFF" />
                  </View>
                </View>
              </Marker>
            )}
          </MapView>
        </TouchableOpacity>
        <View style={styles.locationButtons}>
          <TouchableOpacity
            style={[styles.locationButton, isGettingLocation && { opacity: 0.7 }]}
            onPress={handleUseCurrentLocation}
            disabled={isGettingLocation}
            activeOpacity={0.7}
          >
            {isGettingLocation ? (
              <ActivityIndicator size="small" color="#166534" />
            ) : (
              <MapPin size={16} color="#166534" />
            )}
            <Text style={styles.locationButtonText}>
              {isGettingLocation ? "Getting location..." : "Use Current Location"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.locationButton, isGettingLocation && { opacity: 0.7 }]}
            onPress={handleOpenLocationPicker}
            disabled={isGettingLocation}
            activeOpacity={0.7}
          >
            <MapPin size={16} color="#166534" />
            <Text style={styles.locationButtonText}>Set location on map</Text>
          </TouchableOpacity>
        </View>
      </View>

    </View>
  ), [
    formData.addressLine1,
    formData.addressLine2,
    formData.city,
    formData.state,
    formData.zipCode,
    updateField,
    validationErrors,
    addressSuggestions,
    isLoadingAddressSuggestions,
    showAddressSuggestions,
    handleSelectAddressSuggestion,
  ]);

  const Step3 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <Upload size={32} color="#166534" />
        </View>
        <Text style={styles.stepTitle}>Upload Documents</Text>
        <Text style={styles.stepSubtitle}>
          Add photos and verification documents
        </Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Store Photos *</Text>
        <Text style={styles.helperText}>
          Upload at least 3 photos of your store
        </Text>

        <View style={styles.photoGrid}>
          {formData.storePhotos.map((photo, index) => (
            <View key={photo.url} style={styles.photoItem}>
              <FileText size={24} color="#166534" />
              <Text style={styles.photoName}>Photo {index + 1}</Text>
              <TouchableOpacity
                style={styles.removePhotoBtn}
                onPress={() => handleRemovePhoto(photo.url)}
              >
                <X size={16} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={() => handleFileUpload("photo")}
            disabled={uploadingType === "photo" && uploadProgress > 0 && uploadProgress < 100}
          >
            {uploadingType === "photo" && uploadProgress > 0 && uploadProgress < 100 ? (
              <ActivityIndicator size="small" color="#166534" />
            ) : (
              <>
                <Upload size={24} color="#166534" />
                <Text style={styles.uploadButtonText}>Add Photo</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {uploadingType && uploadProgress > 0 && uploadProgress < 100 && (
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBarBg}>
            <View
              style={[styles.progressBarFill, { width: `${uploadProgress}%` }]}
            />
          </View>
          <Text style={styles.progressText}>
            {uploadingType === "photo" ? "Uploading photo" : uploadingType === "gst" ? "Uploading GST Certificate" : "Uploading Business License"}... {uploadProgress}%
          </Text>
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.label}>GST Certificate *</Text>
        <TouchableOpacity
          style={styles.documentUpload}
          onPress={() => formData.gstDocument ? null : handleFileUpload("gst")}
          disabled={uploadingType === "gst" && uploadProgress > 0 && uploadProgress < 100}
        >
          <FileText
            size={24}
            color={formData.gstDocument ? "#10B981" : "#166534"}
          />
          <View style={styles.documentInfo}>
            <Text style={styles.documentText}>
              {formData.gstDocument
                ? formData.gstDocument.originalName
                : "Upload GST Certificate"}
            </Text>
            <Text style={styles.documentSubtext}>
              PDF, JPG or PNG (Max 10MB)
            </Text>
          </View>
          {formData.gstDocument ? (
            <View style={styles.documentActions}>
              <CheckCircle size={20} color="#10B981" />
              <TouchableOpacity onPress={() => handleRemoveDocument("gst")}>
                <X size={20} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ) : uploadingType === "gst" && uploadProgress > 0 && uploadProgress < 100 ? (
            <ActivityIndicator size="small" color="#166534" />
          ) : null}
        </TouchableOpacity>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business License *</Text>
        <TouchableOpacity
          style={styles.documentUpload}
          onPress={() => formData.licenseDocument ? null : handleFileUpload("license")}
          disabled={uploadingType === "license" && uploadProgress > 0 && uploadProgress < 100}
        >
          <FileText
            size={24}
            color={formData.licenseDocument ? "#10B981" : "#166534"}
          />
          <View style={styles.documentInfo}>
            <Text style={styles.documentText}>
              {formData.licenseDocument
                ? formData.licenseDocument.originalName
                : "Upload Business License"}
            </Text>
            <Text style={styles.documentSubtext}>
              PDF, JPG or PNG (Max 10MB)
            </Text>
          </View>
          {formData.licenseDocument ? (
            <View style={styles.documentActions}>
              <CheckCircle size={20} color="#10B981" />
              <TouchableOpacity onPress={() => handleRemoveDocument("license")}>
                <X size={20} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ) : uploadingType === "license" && uploadProgress > 0 && uploadProgress < 100 ? (
            <ActivityIndicator size="small" color="#166534" />
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );

  const Step4 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.iconHeader}>
        <View style={styles.iconCircle}>
          <CheckCircle size={32} color="#166534" />
        </View>
        <Text style={styles.stepTitle}>Review & Submit</Text>
        <Text style={styles.stepSubtitle}>Please review your information</Text>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Store Information</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Store Name</Text>
          <Text style={styles.reviewValue}>
            {formData.storeName || "Not provided"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Categories</Text>
          <Text style={styles.reviewValue}>
            {formData.categories?.length
              ? formData.categories.map((c) => c.replace(/_/g, ' ')).join(', ')
              : "Not selected"}
          </Text>
        </View>
        {formData.companyId && (
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Company</Text>
            <Text style={styles.reviewValue}>
              {companies.find((c) => c.id === formData.companyId)?.name || "Not selected"}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Location</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Address Line 1</Text>
          <Text style={styles.reviewValue}>
            {formData.addressLine1 || "Not provided"}
          </Text>
        </View>
        {formData.addressLine2 && (
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Address Line 2</Text>
            <Text style={styles.reviewValue}>
              {formData.addressLine2}
            </Text>
          </View>
        )}
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>City</Text>
          <Text style={styles.reviewValue}>
            {formData.city || "Not provided"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>State</Text>
          <Text style={styles.reviewValue}>
            {formData.state || "Not provided"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Zip Code</Text>
          <Text style={styles.reviewValue}>
            {formData.zipCode || "Not provided"}
          </Text>
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewSectionTitle}>Documents</Text>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Store Photos</Text>
          <Text style={styles.reviewValue}>
            {formData.storePhotos.length} photos uploaded
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>GST Certificate</Text>
          <Text style={styles.reviewValue}>
            {formData.gstDocument ? "✓ Uploaded" : "Not uploaded"}
          </Text>
        </View>
        <View style={styles.reviewItem}>
          <Text style={styles.reviewLabel}>Business License</Text>
          <Text style={styles.reviewValue}>
            {formData.licenseDocument ? "✓ Uploaded" : "Not uploaded"}
          </Text>
        </View>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          By submitting, you agree to our Terms of Service and confirm that all
          information provided is accurate.
        </Text>
      </View>
    </View>
  );

  // Fetch store managers
  const fetchStoreManagers = useCallback(async () => {
    if (!existingStore?._id) return;

    setIsLoadingManagers(true);
    try {
      const store = await storeService.get(existingStore._id);
      if (store?.storeManagers && store.storeManagers.length > 0) {
        // Fetch user details for each manager
        const managerPromises = store.storeManagers.map((managerId: string) =>
          userService.get(managerId).catch(() => null)
        );
        const managers = await Promise.all(managerPromises);
        setStoreManagers(managers.filter(Boolean));
      } else {
        setStoreManagers([]);
      }
    } catch (err: any) {
      const errorMessage = handleError(err, 'StoreSetup');
      feedback.error(errorMessage);
      setStoreManagers([]);
    } finally {
      setIsLoadingManagers(false);
    }
  }, [existingStore?._id]);

  // Load store managers when store exists
  useEffect(() => {
    if (existingStore?._id && !showStoreManagers) {
      fetchStoreManagers();
    }
  }, [existingStore?._id, fetchStoreManagers, showStoreManagers]);

  // Add store manager
  const handleAddStoreManager = async () => {
    if (!existingStore?._id) return;

    if (!newManagerData.name || !newManagerData.email || !newManagerData.password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsAddingManager(true);
    try {
      await storeService.addStoreManager(existingStore._id, newManagerData);
      Alert.alert('Success', 'Store manager added successfully');
      setNewManagerData({ name: '', email: '', password: '' });
      setShowAddManagerModal(false);
      fetchStoreManagers();
      await refreshAuthInfo();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to add store manager');
    } finally {
      setIsAddingManager(false);
    }
  };

  // Remove store manager
  const handleRemoveStoreManager = async (managerId: string) => {
    if (!existingStore?._id) return;

    Alert.alert(
      'Remove Store Manager',
      'Are you sure you want to remove this store manager?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await storeService.removeStoreManager(existingStore._id, managerId);
              Alert.alert('Success', 'Store manager removed successfully');
              fetchStoreManagers();
              await refreshAuthInfo();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to remove store manager');
            }
          }
        }
      ]
    );
  };

  const handleSaveGasPrice = async () => {
    if (!existingStore?._id) return;
    const toNum = (s: string) => { const n = parseFloat((s ?? "").trim()); return Number.isFinite(n) && n >= 0 ? n : undefined; };
    const regularCash = toNum(gasPriceRegularCash);
    const regularCredit = toNum(gasPriceRegularCredit);
    const midgradeCash = toNum(gasPriceMidgradeCash);
    const midgradeCredit = toNum(gasPriceMidgradeCredit);
    const dieselCash = toNum(gasPriceDieselCash);
    const dieselCredit = toNum(gasPriceDieselCredit);
    const hasAny = regularCash != null || regularCredit != null || midgradeCash != null || midgradeCredit != null || dieselCash != null || dieselCredit != null;
    if (!hasAny) {
      feedback.error("Enter at least one fuel price (e.g. Regular cash).");
      return;
    }
    setSavingGasPrice(true);
    try {
      await storeService.update(existingStore._id, {
        gasStationPriceUnit: "GALLON",
        ...(regularCash != null && { gasStationPriceRegularCash: regularCash }),
        ...(regularCredit != null && { gasStationPriceRegularCredit: regularCredit }),
        ...(midgradeCash != null && { gasStationPriceMidgradeCash: midgradeCash }),
        ...(midgradeCredit != null && { gasStationPriceMidgradeCredit: midgradeCredit }),
        ...(dieselCash != null && { gasStationPriceDieselCash: dieselCash }),
        ...(dieselCredit != null && { gasStationPriceDieselCredit: dieselCredit }),
        gasStationPrice: regularCash ?? existingStore?.gasStationPrice,
      });
      setShowGasPriceModal(false);
      await refreshAuthInfo();
      feedback.success("Gas prices updated.");
    } catch (err: any) {
      feedback.error(err?.response?.data?.message || err?.message || "Failed to update gas prices.");
    } finally {
      setSavingGasPrice(false);
    }
  };

  const openStoreHoursModal = useCallback(() => {
    const hours = existingStore?.openingHours;
    if (Array.isArray(hours) && hours.length > 0) {
      const byDay = new Map(hours.map((e) => [e.day, e]));
      const normalized = WEEK_DAYS.map((day) => byDay.get(day) || { day, isClosed: true });
      setOpeningHoursModal(normalized);
      const all24 = normalized.every((e) => e.is24hr === true);
      setStoreHoursModalType(all24 ? "24x7" : "byDay");
    } else {
      setOpeningHoursModal(defaultOpeningHours());
      setStoreHoursModalType("byDay");
    }
    setShowStoreHoursModal(true);
  }, [existingStore?.openingHours]);

  const updateOpeningHoursModalDay = useCallback((day: string, update: Partial<OpeningHoursEntry>) => {
    setOpeningHoursModal((prev) =>
      prev.map((e) => {
        if (e.day !== day) return e;
        const next = { ...e, ...update };
        if (update.is24hr === true) {
          next.isClosed = false;
          next.open = undefined;
          next.close = undefined;
        } else if (update.isClosed === true) {
          next.is24hr = false;
          next.open = undefined;
          next.close = undefined;
        }
        return next;
      })
    );
  }, []);

  const applyTimePickerSelectionBase = (
    date: Date,
    target: { day: string; field: "open" | "close"; context: "wizard" | "modal" }
  ) => {
    const hhmm = formatDateToHHmm(date);
    const update: Partial<OpeningHoursEntry> =
      target.field === "open"
        ? { open: hhmm, is24hr: false, isClosed: false }
        : { close: hhmm, is24hr: false, isClosed: false };
    if (target.context === "wizard") {
      updateOpeningHoursDay(target.day, update);
    } else {
      updateOpeningHoursModalDay(target.day, update);
    }
    setTimePickerFor(null);
  };

  const applyTimePickerSelection = useCallback(applyTimePickerSelectionBase, [updateOpeningHoursDay, updateOpeningHoursModalDay]);

  const setStoreHoursModalTypeHandler = useCallback((type: StoreHoursType) => {
    setStoreHoursModalType(type);
    if (type === "24x7") {
      setOpeningHoursModal(WEEK_DAYS.map((day) => ({ day, is24hr: true })));
    }
  }, []);

  const formatOpeningHoursSummary = useCallback((hours: OpeningHoursEntry[] | undefined): string => {
    if (!Array.isArray(hours) || hours.length === 0) return "Not set";
    const all24 = hours.every((e) => e.is24hr === true);
    if (all24) return "Open 24 hours";
    const allClosed = hours.every((e) => e.isClosed === true);
    if (allClosed) return "Closed";
    const openDays = hours.filter((e) => !e.isClosed && (e.open || e.close));
    if (openDays.length === 0) return "Closed";
    const parts = openDays.map((e) => {
      const day = e.day.charAt(0).toUpperCase() + e.day.slice(1, 3);
      if (e.is24hr) return `${day} 24h`;
      const open = e.open ? formatTime24to12(e.open) : "";
      const close = e.close ? formatTime24to12(e.close) : "";
      return open && close ? `${day} ${open}–${close}` : day;
    });
    return parts.join(" · ");
  }, []);

  const handleSaveStoreHours = async () => {
    if (!existingStore?._id) return;
    setSavingStoreHours(true);
    try {
      const payload = storeHoursModalType === "24x7"
        ? WEEK_DAYS.map((day) => ({ day, is24hr: true }))
        : openingHoursModal.map((e) => {
          if (e.is24hr) return { day: e.day, is24hr: true };
          if (e.isClosed) return { day: e.day, isClosed: true };
          return { day: e.day, open: e.open || "09:00", close: e.close || "18:00" };
        });
      await storeService.update(existingStore._id, { openingHours: payload });
      await refreshAuthInfo();
      setShowStoreHoursModal(false);
      feedback.success("Store hours updated.");
    } catch (err: any) {
      feedback.error(err?.response?.data?.message || err?.message || "Failed to update store hours.");
    } finally {
      setSavingStoreHours(false);
    }
  };

  // Inline approval content so ScrollView has stable identity and scroll position is preserved
  // (defining ApprovalPending as inner component caused remount on every re-render and scroll reset)

  const handleManageStorePress = useCallback(async () => {
    if (!existingStore) return;

    try {
      // Map existing store data back into wizard formData
      const store: any = existingStore;

      // Opening hours normalization
      let openingHours: OpeningHoursEntry[] = defaultOpeningHours();
      if (Array.isArray(store.openingHours) && store.openingHours.length > 0) {
        const byDay = new Map(
          (store.openingHours as OpeningHoursEntry[]).map((e) => [e.day, e])
        );
        openingHours = WEEK_DAYS.map((day) => byDay.get(day) || { day, isClosed: true });
      }

      const all24 = openingHours.every((e) => e.is24hr === true);
      const storeHoursType: StoreHoursType = all24 ? "24x7" : "byDay";

      // Location mapping - use structured fields; fallback to parsing combined address for old stores
      const location: any = store.location || {};
      let latitude = "";
      let longitude = "";
      if (location.geo?.coordinates && location.geo.coordinates.length === 2) {
        longitude = String(location.geo.coordinates[0] ?? "");
        latitude = String(location.geo.coordinates[1] ?? "");
      }
      let addressLine1 = location.addressLine1 ?? "";
      let addressLine2 = location.addressLine2 ?? "";
      let city = location.city ?? "";
      let state = location.state ?? location.region ?? "";
      const zipCode = location.zip ?? location.postalCode ?? "";
      // Fallback: parse combined address for stores saved before structured fields existed
      if (location.address && typeof location.address === "string") {
        const parts = location.address.split(",").map((s: string) => s.trim()).filter(Boolean);
        if (parts.length >= 2 && (!city || !state)) {
          if (!state) state = parts[parts.length - 1] ?? "";
          if (!city) city = parts[parts.length - 2] ?? "";
          if (!addressLine1 && parts.length > 2) addressLine1 = parts.slice(0, -2).join(", ");
        }
        if (!addressLine1 && parts.length > 0) addressLine1 = parts[0] ?? location.address;
      }
      if (!addressLine1 && location.address) addressLine1 = String(location.address);

      // Photos and documents mapping
      const storePhotos: UploadedFile[] = Array.isArray(store.photos)
        ? store.photos.map((url: string, index: number) => ({
          url,
          originalName: `Photo ${index + 1}`,
        }))
        : [];

      const gstDocumentUrl: string | undefined = store.gstDocument;
      const licenseDocumentUrl: string | undefined = store.licenseDocument;

      const metadata: Record<string, any> | undefined = store.metadata;

      const mappedFormData: FormData = {
        storeName: store.name || "",
        categories:
          (Array.isArray(store.categories) && store.categories.length > 0
            ? store.categories
            : store.category
              ? [store.category]
              : []) || [],
        gasStationPrice: "",
        gasStationPriceUnit: store.gasStationPriceUnit || "GALLON",
        gasStationPriceRegularCash:
          store.gasStationPriceRegularCash != null
            ? String(store.gasStationPriceRegularCash)
            : "",
        gasStationPriceRegularCredit:
          store.gasStationPriceRegularCredit != null
            ? String(store.gasStationPriceRegularCredit)
            : "",
        gasStationPriceMidgradeCash:
          store.gasStationPriceMidgradeCash != null
            ? String(store.gasStationPriceMidgradeCash)
            : "",
        gasStationPriceMidgradeCredit:
          store.gasStationPriceMidgradeCredit != null
            ? String(store.gasStationPriceMidgradeCredit)
            : "",
        gasStationPriceDieselCash:
          store.gasStationPriceDieselCash != null
            ? String(store.gasStationPriceDieselCash)
            : "",
        gasStationPriceDieselCredit:
          store.gasStationPriceDieselCredit != null
            ? String(store.gasStationPriceDieselCredit)
            : "",
        companyId: (() => {
          const cid = store.companyId ?? (store as any).company?._id;
          return cid != null ? String(cid) : null;
        })(),
        storeHoursType,
        openingHours,
        addressLine1,
        addressLine2,
        city,
        state,
        zipCode,
        latitude,
        longitude,
        storePhotos,
        gstDocument: gstDocumentUrl
          ? {
            url: gstDocumentUrl,
            originalName:
              (metadata && (metadata.gstDocument as string)) || "GST Certificate",
          }
          : null,
        licenseDocument: licenseDocumentUrl
          ? {
            url: licenseDocumentUrl,
            originalName:
              (metadata && (metadata.licenseDocument as string)) ||
              "Business License",
          }
          : null,
      };

      setFormData(mappedFormData);
      setCurrentStep(1);
      setIsEditingExistingStore(true);
      setIsSubmitted(false);

      // Clear any stale draft for creation flow
      await AsyncStorage.removeItem(STORE_SETUP_STORAGE_KEY);
      await AsyncStorage.removeItem(STORE_SETUP_STEP_KEY);
    } catch (err: any) {
      const errorMessage = handleError(err, "StoreSetup");
      feedback.error(errorMessage);
    }
  }, [existingStore, feedback]);

  const approvalContent = (
    <>
      {/* Success Card - Centered */}
      <View style={styles.successCard}>
        {/* Animated Success Icon */}
        <View style={styles.successIconContainer}>
          <View style={[
            styles.successIconOuter,
            !existingStore?.verified && {
              backgroundColor: '#FEF3C7', // Light yellow/orange for pending
            }
          ]}>
            <View style={[
              styles.successIconInner,
              !existingStore?.verified && {
                backgroundColor: '#F59E0B', // Orange for pending
                shadowColor: '#F59E0B',
              }
            ]}>
              {existingStore?.verified ? (
                <Check color="#FFF" size={48} strokeWidth={3.5} />
              ) : (
                <Clock color="#FFF" size={48} strokeWidth={3.5} />
              )}
            </View>
          </View>
        </View>

        <Text style={styles.successTitle}>
          {existingStore?.verified
            ? "Setup Complete!"
            : "Pending Approval"}
        </Text>

        <Text style={styles.successDescription}>
          {existingStore?.verified
            ? "Your store is approved and ready to use."
            : "We're reviewing your store. You'll get a notification when it's approved."}
        </Text>

        {/* Store Info Card */}
        <View style={styles.storeInfoCard}>
          <View style={styles.storeInfoRow}>
            <View style={styles.storeInfoLabel}>
              <View style={styles.statusDot} />
              <Text style={styles.infoLabelText}>STATUS</Text>
            </View>
            {existingStore?.verified ? (
              <View style={styles.verifiedBadge}>
                <Check color="#059669" size={14} strokeWidth={3} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : (
              <View style={styles.pendingBadge}>
                <Clock color="#F59E0B" size={14} strokeWidth={3} />
                <Text style={styles.pendingText}>Pending Approval</Text>
              </View>
            )}
          </View>

          <View style={styles.divider} />

          <View style={styles.storeInfoRow}>
            <Text style={styles.infoLabelText}>STORE NAME</Text>
            <Text style={styles.storeName}>{existingStore?.name || formData.storeName || 'Store All'}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.approvalButton}
          onPress={handleManageStorePress}
          activeOpacity={0.85}
        >
          <View style={styles.approvalButtonIconWrap}>
            <Store size={18} color="#166534" strokeWidth={2.25} />
          </View>
          <Text style={styles.approvalButtonText}>Manage Store</Text>
          <View style={styles.approvalButtonArrow}>
            <ChevronRight size={18} color="#166534" strokeWidth={2.5} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Store Managers Section - Owner only; hidden from store managers */}
      {user?.role !== UserRole.STORE_MANAGER && (
        <View style={styles.managersCard}>
          <View style={styles.managersHeader}>
            <View style={styles.managersHeaderLeft}>
              <View style={styles.iconBox}>
                <UserCircle2 color="#166534" size={20} strokeWidth={2.5} />
              </View>
              <View>
                <Text style={styles.managersTitle}>Store Managers</Text>
                <Text style={styles.managersSubtitle}>{storeManagers.length} Active</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setShowAddManagerModal(true)}
              style={styles.addButton}
              activeOpacity={0.8}
            >
              <Plus color="#FFF" size={18} strokeWidth={3} />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>

          {/* Manager List */}
          {isLoadingManagers ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#166534" />
              <Text style={styles.loadingText}>Loading managers...</Text>
            </View>
          ) : storeManagers.length === 0 ? (
            <View style={styles.emptyManagersContainer}>
              <UserCircle2 size={40} color="#9CA3AF" />
              <Text style={styles.emptyManagersText}>No managers yet</Text>
              <Text style={styles.emptyManagersSubtext}>Tap Add to invite someone</Text>
            </View>
          ) : (
            storeManagers.map((manager: any, index: number) => (
              <View
                key={manager._id}
                style={[
                  styles.managerItem,
                  index < storeManagers.length - 1 && styles.managerItemMargin
                ]}
              >
                <View style={styles.managerLeft}>
                  <View style={styles.managerAvatar}>
                    <Text style={styles.managerAvatarText}>
                      {(manager.name || 'A').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.managerInfo}>
                    <Text style={styles.managerName}>{manager.name || 'No name'}</Text>
                    <View style={styles.emailContainer}>
                      <Mail color="#9CA3AF" size={11} />
                      <Text style={styles.managerEmail}>{manager.email}</Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleRemoveStoreManager(manager._id)}
                  style={styles.deleteButton}
                  activeOpacity={0.7}
                >
                  <Trash2 color="#EF4444" size={16} strokeWidth={2} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {/* Go to Dashboard Button */}
      <TouchableOpacity
        style={[styles.approvalButton, { justifyContent: 'center', gap: 8 }]}
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}
      >
        <Text style={[styles.approvalButtonText, { flex: 0 }]}>Go to Dashboard</Text>
        <ChevronRight size={18} color="#166534" strokeWidth={2.5} />
      </TouchableOpacity>
    </>
  );

  // Show message if store already exists and we're not in edit mode
  if ((existingStore && !isEditingExistingStore) || (!existingStore && isSubmitted)) {
    return (
      <View style={styles.container}>
        <View style={styles.globalHeader}>
          {/* Decorative Pattern Circles */}
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
            <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
          </View>
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.globalButton}
              onPress={() => navigation.goBack()}
            >
              <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={styles.headerTitleCenter}>
              <Text style={styles.globalHeaderTitle}>Manage Store</Text>
            </View>
            <View style={styles.globalPlaceholder} />
          </View>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.approvalScrollContent}
        >
          {approvalContent}
        </ScrollView>

        {/* Add Store Manager Modal */}
        <Modal
          visible={showAddManagerModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowAddManagerModal(false)}
          statusBarTranslucent
        >
          <ModalDimmedBackdrop
            onRequestClose={() => {
              setShowAddManagerModal(false);
              setNewManagerData({ name: '', email: '', password: '' });
            }}
            backdropColor="rgba(0,0,0,0.65)"
          >
            <KeyboardAvoidingView
              style={styles.modalKeyboardAvoid}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 20}
              pointerEvents="box-none"
            >
              <View style={[styles.modalOverlayContent, { maxHeight: '92%', flex: 0, alignSelf: 'center', width: '100%' }]} pointerEvents="box-none">
                <ScrollView
                  style={{ width: '100%' }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 20, paddingHorizontal: 24 }}
                >
                  <View style={styles.modalContent}>
                    {/* Modal Header */}
                    <View style={styles.modalHeader}>
                      <View style={styles.modalIconBox}>
                        <UserCircle2 color="#166534" size={20} strokeWidth={2.5} />
                      </View>
                      <Text style={styles.modalTitle}>Add Store Manager</Text>
                      <TouchableOpacity
                        onPress={() => {
                          setShowAddManagerModal(false);
                          setNewManagerData({ name: '', email: '', password: '' });
                        }}
                        style={styles.closeButton}
                        activeOpacity={0.7}
                      >
                        <X color="#6B7280" size={20} strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>

                    {/* Name Input */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>
                        Full Name <Text style={styles.required}>*</Text>
                      </Text>
                      <View style={styles.modalInputWrapper}>
                        <UserCircle2 color="#9CA3AF" size={18} strokeWidth={2} />
                        <TextInput
                          value={newManagerData.name}
                          onChangeText={(text) => setNewManagerData({ ...newManagerData, name: text })}
                          placeholder="Enter manager name"
                          placeholderTextColor="#9CA3AF"
                          style={styles.modalInput}
                          autoCapitalize="words"
                        />
                      </View>
                    </View>

                    {/* Email Input */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>
                        Email Address <Text style={styles.required}>*</Text>
                      </Text>
                      <View style={styles.modalInputWrapper}>
                        <Mail color="#9CA3AF" size={18} strokeWidth={2} />
                        <TextInput
                          value={newManagerData.email}
                          onChangeText={(text) => setNewManagerData({ ...newManagerData, email: text })}
                          placeholder="Enter manager email"
                          placeholderTextColor="#9CA3AF"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          style={styles.modalInput}
                        />
                      </View>
                    </View>

                    {/* Password Input */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>
                        Password <Text style={styles.required}>*</Text>
                      </Text>
                      <View style={styles.modalInputWrapper}>
                        <Lock color="#9CA3AF" size={18} strokeWidth={2} />
                        <TextInput
                          value={newManagerData.password}
                          onChangeText={(text) => setNewManagerData({ ...newManagerData, password: text })}
                          placeholder="Enter password"
                          placeholderTextColor="#9CA3AF"
                          secureTextEntry
                          style={styles.modalInput}
                        />
                      </View>
                    </View>

                    {/* Action Buttons */}
                    <View style={styles.modalActions}>
                      <TouchableOpacity
                        onPress={() => {
                          setShowAddManagerModal(false);
                          setNewManagerData({ name: '', email: '', password: '' });
                        }}
                        style={styles.cancelButton}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleAddStoreManager}
                        style={[styles.submitButton, isAddingManager && { opacity: 0.6 }]}
                        activeOpacity={0.8}
                        disabled={isAddingManager}
                      >
                        {isAddingManager ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Check color="#FFF" size={18} strokeWidth={3} />
                            <Text style={styles.submitButtonText}>Add Manager</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </ModalDimmedBackdrop>
        </Modal>

        {/* Change gas prices modal - gas stations only */}
        <Modal
          visible={showGasPriceModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowGasPriceModal(false)}
          statusBarTranslucent
        >
          <ModalDimmedBackdrop
            onRequestClose={() => setShowGasPriceModal(false)}
            backdropColor="rgba(0,0,0,0.65)"
          >
            <KeyboardAvoidingView
              style={styles.modalKeyboardAvoid}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 20}
              pointerEvents="box-none"
            >
              <View style={[styles.modalOverlayContent, { maxHeight: '92%', flex: 0, alignSelf: 'center', width: '100%' }]} pointerEvents="box-none">
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  style={{ width: '100%' }}
                  contentContainerStyle={{
                    flexGrow: 1,
                    justifyContent: 'center',
                    paddingVertical: 20,
                    paddingHorizontal: 4,
                    alignItems: 'center',
                  }}
                >
                  <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                      <View style={styles.modalIconBox}>
                        <Store color="#166534" size={20} strokeWidth={2.5} />
                      </View>
                      <Text style={styles.modalTitle}>Change gas prices</Text>
                      <TouchableOpacity onPress={() => setShowGasPriceModal(false)} style={styles.closeButton} activeOpacity={0.7}>
                        <X color="#6B7280" size={20} strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.gasPriceModalHint}>Set fuel prices per gallon (Regular, Midgrade, Diesel — Cash and Credit). Customers may also report prices in the Find app.</Text>
                    <ScrollView style={{ maxHeight: 320, width: '100%' }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingRight: 4 }}>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Regular</Text>
                        <View style={{ flexDirection: "row", gap: 12, marginTop: 6 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.inputLabel, { fontSize: 12, marginBottom: 4 }]}>Cash</Text>
                            <View style={(styles as Record<string, object>).gasPriceInputWrapper}>
                              <Text style={(styles as Record<string, object>).gasPriceCurrency}>$</Text>
                              <TextInput
                                style={(styles as Record<string, object>).gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={gasPriceRegularCash}
                                onChangeText={(text) => setGasPriceRegularCash(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={(styles as Record<string, object>).gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.inputLabel, { fontSize: 12, marginBottom: 4 }]}>Credit</Text>
                            <View style={(styles as Record<string, object>).gasPriceInputWrapper}>
                              <Text style={(styles as Record<string, object>).gasPriceCurrency}>$</Text>
                              <TextInput
                                style={(styles as Record<string, object>).gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={gasPriceRegularCredit}
                                onChangeText={(text) => setGasPriceRegularCredit(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={(styles as Record<string, object>).gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Midgrade</Text>
                        <View style={{ flexDirection: "row", gap: 12, marginTop: 6 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.inputLabel, { fontSize: 12, marginBottom: 4 }]}>Cash</Text>
                            <View style={(styles as Record<string, object>).gasPriceInputWrapper}>
                              <Text style={(styles as Record<string, object>).gasPriceCurrency}>$</Text>
                              <TextInput
                                style={(styles as Record<string, object>).gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={gasPriceMidgradeCash}
                                onChangeText={(text) => setGasPriceMidgradeCash(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={(styles as Record<string, object>).gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.inputLabel, { fontSize: 12, marginBottom: 4 }]}>Credit</Text>
                            <View style={(styles as Record<string, object>).gasPriceInputWrapper}>
                              <Text style={(styles as Record<string, object>).gasPriceCurrency}>$</Text>
                              <TextInput
                                style={(styles as Record<string, object>).gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={gasPriceMidgradeCredit}
                                onChangeText={(text) => setGasPriceMidgradeCredit(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={(styles as Record<string, object>).gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Diesel</Text>
                        <View style={{ flexDirection: "row", gap: 12, marginTop: 6 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.inputLabel, { fontSize: 12, marginBottom: 4 }]}>Cash</Text>
                            <View style={(styles as Record<string, object>).gasPriceInputWrapper}>
                              <Text style={(styles as Record<string, object>).gasPriceCurrency}>$</Text>
                              <TextInput
                                style={(styles as Record<string, object>).gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={gasPriceDieselCash}
                                onChangeText={(text) => setGasPriceDieselCash(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={(styles as Record<string, object>).gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.inputLabel, { fontSize: 12, marginBottom: 4 }]}>Credit</Text>
                            <View style={(styles as Record<string, object>).gasPriceInputWrapper}>
                              <Text style={(styles as Record<string, object>).gasPriceCurrency}>$</Text>
                              <TextInput
                                style={(styles as Record<string, object>).gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={gasPriceDieselCredit}
                                onChangeText={(text) => setGasPriceDieselCredit(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={(styles as Record<string, object>).gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    </ScrollView>
                    <View style={styles.modalActions}>
                      <TouchableOpacity onPress={() => setShowGasPriceModal(false)} style={styles.cancelButton} activeOpacity={0.7}>
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleSaveGasPrice}
                        style={[styles.submitButton, savingGasPrice && { opacity: 0.6 }]}
                        activeOpacity={0.8}
                        disabled={savingGasPrice}
                      >
                        {savingGasPrice ? <ActivityIndicator size="small" color="#FFFFFF" /> : <><Check color="#FFF" size={18} strokeWidth={3} /><Text style={styles.submitButtonText}>Save</Text></>}
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </ModalDimmedBackdrop>
        </Modal>

        {/* Change store hours modal - full screen */}
        <Modal
          visible={showStoreHoursModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowStoreHoursModal(false)}
          statusBarTranslucent
        >
          <ModalDimmedBackdrop
            onRequestClose={() => setShowStoreHoursModal(false)}
            contentLayout="bottom"
            backdropColor="rgba(0,0,0,0.65)"
          >
            <KeyboardAvoidingView
              style={styles.modalKeyboardAvoid}
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 20}
              pointerEvents="box-none"
            >
              <View style={[styles.modalOverlayContent, { justifyContent: "flex-start", paddingHorizontal: 16, maxHeight: "92%", width: "100%" }]} pointerEvents="box-none">
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={true}
                  style={{ width: "100%" }}
                  contentContainerStyle={{
                    paddingVertical: 20,
                    paddingHorizontal: 16,
                    paddingBottom: 40,
                  }}
                >
                  <View style={[styles.modalContent, { maxWidth: "100%", borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: "hidden" }]}>
                    <View style={styles.modalHeader}>
                      <View style={styles.modalIconBox}>
                        <Clock color="#166534" size={20} strokeWidth={2.5} />
                      </View>
                      <Text style={styles.modalTitle}>Change Store Hours</Text>
                      <TouchableOpacity
                        onPress={() => setShowStoreHoursModal(false)}
                        style={styles.closeButton}
                        activeOpacity={0.7}
                      >
                        <X color="#6B7280" size={20} strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.gasPriceModalHint}>
                      Set when your store is open. Choose 24×7 or set hours for each day.
                    </Text>
                    <View style={styles.inputGroup}>
                      <View style={(styles as Record<string, object>).storeHoursTypeRow}>
                        <TouchableOpacity
                          style={[
                            (styles as Record<string, object>).storeHoursTypeChip,
                            storeHoursModalType === "24x7" && (styles as Record<string, object>).storeHoursTypeChipActive,
                          ]}
                          onPress={() => setStoreHoursModalTypeHandler("24x7")}
                        >
                          <Clock
                            size={18}
                            color={storeHoursModalType === "24x7" ? "#166534" : "#6B7280"}
                            style={(styles as Record<string, object>).storeHoursTypeIcon}
                          />
                          <Text
                            style={[
                              (styles as Record<string, object>).storeHoursTypeChipText,
                              storeHoursModalType === "24x7" && (styles as Record<string, object>).storeHoursTypeChipTextActive,
                            ]}
                          >
                            24×7 open
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            (styles as Record<string, object>).storeHoursTypeChip,
                            storeHoursModalType === "byDay" && (styles as Record<string, object>).storeHoursTypeChipActive,
                          ]}
                          onPress={() => setStoreHoursModalTypeHandler("byDay")}
                        >
                          <Text
                            style={[
                              (styles as Record<string, object>).storeHoursTypeChipText,
                              storeHoursModalType === "byDay" && (styles as Record<string, object>).storeHoursTypeChipTextActive,
                            ]}
                          >
                            Set hours by day
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    {storeHoursModalType === "24x7" && (
                      <Text style={(styles as Record<string, object>).storeHours24x7Note}>
                        Open 24 hours, every day
                      </Text>
                    )}
                    {storeHoursModalType === "byDay" && (
                      <View style={styles.storeHoursCard}>
                        {openingHoursModal.map((entry, index) => {
                          const isClosed = entry.isClosed === true;
                          const isCustom = !isClosed;
                          const dayLabel = entry.day.charAt(0).toUpperCase() + entry.day.slice(1);
                          const isLast = index === openingHoursModal.length - 1;
                          return (
                            <View key={entry.day} style={[styles.storeHoursRowModal, isLast && styles.storeHoursRowLast]}>
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                                <Text style={styles.storeHoursDay}>{dayLabel}</Text>
                                <View style={styles.storeHoursOptions}>
                                  <TouchableOpacity
                                    style={[styles.storeHoursChip, isClosed && styles.storeHoursChipActive]}
                                    onPress={() => updateOpeningHoursModalDay(entry.day, { isClosed: true })}
                                  >
                                    <Text style={[styles.storeHoursChipText, isClosed && styles.storeHoursChipTextActive]}>
                                      Closed
                                    </Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[styles.storeHoursChip, isCustom && styles.storeHoursChipActive]}
                                    onPress={() =>
                                      updateOpeningHoursModalDay(entry.day, {
                                        isClosed: false,
                                        is24hr: false,
                                        open: entry.open || "09:00",
                                        close: entry.close || "18:00",
                                      })
                                    }
                                  >
                                    <Text style={[styles.storeHoursChipText, isCustom && styles.storeHoursChipTextActive]}>
                                      Hours
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                              {isCustom && (
                                <View style={styles.storeHoursTimeRow}>
                                  <TouchableOpacity
                                    style={styles.storeHoursTimeInput}
                                    onPress={() => openTimePicker(entry.day, "open", "modal", entry.open)}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[styles.storeHoursTimeInputText, !entry.open && styles.storeHoursTimePlaceholder]}>
                                      {entry.open ? formatTime24to12(entry.open) : "10:30 am"}
                                    </Text>
                                  </TouchableOpacity>
                                  <Text style={styles.storeHoursTimeDash}>–</Text>
                                  <TouchableOpacity
                                    style={styles.storeHoursTimeInput}
                                    onPress={() => openTimePicker(entry.day, "close", "modal", entry.close)}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[styles.storeHoursTimeInputText, !entry.close && styles.storeHoursTimePlaceholder]}>
                                      {entry.close ? formatTime24to12(entry.close) : "10:00 pm"}
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    )}
                    <View style={styles.modalActions}>
                      <TouchableOpacity
                        onPress={() => setShowStoreHoursModal(false)}
                        style={styles.cancelButton}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleSaveStoreHours}
                        style={[styles.submitButton, savingStoreHours && { opacity: 0.6 }]}
                        activeOpacity={0.8}
                        disabled={savingStoreHours}
                      >
                        {savingStoreHours ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Check color="#FFF" size={18} strokeWidth={3} />
                            <Text style={styles.submitButtonText}>Save</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </ModalDimmedBackdrop>
        </Modal>

        {/* Time picker — Android: native, iOS: modal with Confirm */}
        {timePickerFor && Platform.OS === "android" && (
          <DateTimePicker
            value={timePickerTempDate}
            mode="time"
            is24Hour={false}
            display="default"
            onChange={onTimePickerChange}
          />
        )}
        {timePickerFor && Platform.OS === "ios" && (
          <Modal visible transparent animationType="fade">
            <TouchableOpacity
              style={styles.pickerOverlay}
              activeOpacity={1}
              onPress={() => setTimePickerFor(null)}
            >
              <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => { }}>
                <Text style={styles.pickerTitle}>
                  {timePickerFor?.field === "open" ? "Opening time" : "Closing time"}
                </Text>
                <DateTimePicker
                  value={timePickerTempDate}
                  mode="time"
                  is24Hour={false}
                  display="spinner"
                  onChange={onTimePickerChange}
                  style={{ width: "100%" }}
                />
                <TouchableOpacity
                  style={{
                    backgroundColor: "#166534",
                    borderRadius: 12,
                    paddingVertical: 14,
                    alignItems: "center",
                    marginTop: 8,
                  }}
                  onPress={confirmIosTimePicker}
                >
                  <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 15 }}>Confirm</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>
        )}
      </View>
    );
  }

  // Show error if user is not authenticated
  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.globalHeader}>
          {/* Decorative Pattern Circles */}
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
            <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
          </View>
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.globalButton}
              onPress={() => navigation.goBack()}
            >
              <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={styles.headerTitleCenter}>
              <Text style={styles.globalHeaderTitle}>Manage Store</Text>
            </View>
            <View style={styles.globalPlaceholder} />
          </View>
        </View>
        <View style={styles.approvalContainer}>
          <Text style={styles.approvalTitle}>Authentication Required</Text>
          <Text style={styles.approvalSubtitle}>
            Please log in to set up your store.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.globalHeader}>
        {/* Decorative Pattern Circles */}
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.globalButton}
            onPress={() => {
              if (currentStep > 1) {
                prevStep();
              } else if (isEditingExistingStore) {
                setIsEditingExistingStore(false);
              } else {
                navigation.goBack();
              }
            }}
          >
            <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerTitleCenter}>
            <Text style={styles.globalHeaderTitle}>Store Setup</Text>
            <Text style={styles.globalHeaderStepSubtitle}>
              Step {currentStep} of 4 · {SETUP_STEP_LABELS[currentStep - 1]}
            </Text>
          </View>
          <View style={styles.globalPlaceholder} />
        </View>
      </View>

      <ProgressBar />

      {isEditingExistingStore && (
        <View style={(styles as any).editingBanner}>
          <Text style={(styles as any).editingBannerTitle}>Editing existing store</Text>
          <Text style={(styles as any).editingBannerText}>
            Changes you make here will be sent back to the admin for review.
          </Text>
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={stepScrollRef}
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.scrollViewContent}
        >
          <Pressable
            style={{ flexGrow: 1 }}
            onPress={() => {
              setShowAddressSuggestions(false);
              Keyboard.dismiss();
            }}
          >
            {authLoading ? (
              <View style={{ paddingHorizontal: 20, paddingTop: 24 }}>
                <Skeleton width={100} height={16} borderRadius={4} style={{ marginBottom: 16 }} />
                <SkeletonCard style={{ padding: 16, marginBottom: 12 }}>
                  <Skeleton width={80} height={14} borderRadius={4} />
                  <Skeleton width="100%" height={48} borderRadius={8} style={{ marginTop: 8 }} />
                </SkeletonCard>
                <SkeletonCard style={{ padding: 16, marginBottom: 12 }}>
                  <Skeleton width={60} height={14} borderRadius={4} />
                  <Skeleton width="100%" height={48} borderRadius={8} style={{ marginTop: 8 }} />
                </SkeletonCard>
                <Skeleton width={120} height={16} borderRadius={4} style={{ marginTop: 24, marginBottom: 12 }} />
                <SkeletonCard style={{ padding: 16 }}>
                  <Skeleton width={70} height={14} borderRadius={4} />
                  <Skeleton width="100%" height={80} borderRadius={8} style={{ marginTop: 8 }} />
                </SkeletonCard>
              </View>
            ) : (
              <>
                {currentStep === 1 && Step1}
                {currentStep === 2 && Step2}
                {currentStep === 3 && <Step3 />}
                {currentStep === 4 && <Step4 />}
              </>
            )}
          </Pressable>
        </ScrollView>

        <View
          style={[
            styles.buttonContainer,
            keyboardVisible && styles.buttonContainerKeyboardOpen,
          ]}
        >
          {currentStep > 1 && (
            <TouchableOpacity style={styles.backButton} onPress={prevStep}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.nextButton,
              currentStep === 1 && styles.nextButtonFull,
              isLoading && styles.nextButtonDisabled,
            ]}
            onPress={currentStep === 4 ? handleSubmit : nextStep}
            disabled={isLoading}
            activeOpacity={0.92}
          >
            {isLoading ? (
              <LinearGradient
                colors={["#15803d", "#166534", "#14532d"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.nextButtonGradient}
              >
                <ActivityIndicator size="small" color="#fff" />
              </LinearGradient>
            ) : (
              <LinearGradient
                colors={["#15803d", "#166534", "#14532d"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.nextButtonGradient}
              >
                <Text style={styles.nextButtonText}>
                  {currentStep === 4 ? "Submit for Review" : "Continue"}
                </Text>
                <ChevronRight size={20} color="#fff" strokeWidth={2.5} />
              </LinearGradient>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <LocationPicker
        visible={showLocationPicker}
        initialLatitude={formData.latitude ? parseFloat(formData.latitude) : undefined}
        initialLongitude={formData.longitude ? parseFloat(formData.longitude) : undefined}
        onSelect={handleLocationSelect}
        onClose={() => {
          setShowLocationPicker(false);
          // Clear flag when picker is closed
          isLocationPickerOpen.current = false;
          // Ensure state is saved when closing
          AsyncStorage.setItem(STORE_SETUP_STORAGE_KEY, JSON.stringify(formData)).catch(console.error);
        }}
      />

      {/* Time picker for Step 1 store hours */}
      {timePickerFor && Platform.OS === "android" && (
        <DateTimePicker
          value={timePickerTempDate}
          mode="time"
          is24Hour={false}
          display="default"
          onChange={onTimePickerChange}
        />
      )}
      {timePickerFor && Platform.OS === "ios" && (
        <Modal visible transparent animationType="fade">
          <TouchableOpacity
            style={styles.pickerOverlay}
            activeOpacity={1}
            onPress={() => setTimePickerFor(null)}
          >
            <TouchableOpacity style={styles.pickerContent} activeOpacity={1} onPress={() => { }}>
              <Text style={styles.pickerTitle}>
                {timePickerFor?.field === "open" ? "Opening time" : "Closing time"}
              </Text>
              <DateTimePicker
                value={timePickerTempDate}
                mode="time"
                is24Hour={false}
                display="spinner"
                onChange={onTimePickerChange}
                style={{ width: "100%" }}
              />
              <TouchableOpacity
                style={{
                  backgroundColor: "#166534",
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: "center",
                  marginTop: 8,
                }}
                onPress={confirmIosTimePicker}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 15 }}>Confirm</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
};


export default StoreSetupWizard;
