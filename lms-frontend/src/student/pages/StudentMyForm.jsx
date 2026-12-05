import React, { useEffect, useRef, useState } from "react";
import "../../employee/styles/employeefrom.css";
import "../../employee/styles/employee.css";
import api from "../../api/axios";
import genderService from "../../person/services/genderService";
import nationalityService from "../../person/services/nationalityService";
import StudentLayout from "../layouts/StudentLayout";
import MainRegistrationForm from "../../shared/registration/MainRegistrationForm";
import StudentReviewSection from "../components/StudentReviewSection";
import EmployeeStepper from "../../employee/components/EmployeeStepper";
import PageTitle from "../../shared/components/PageTitle";
import { useToast } from "../../shared/components/ToastContext";
import FinalPolicyConsentModal from "../components/FinalPolicyConsentModal";
import studentPolicyService from "../services/studentPolicyService";
import "../styles/student-policy.css";
import {
  formatPhoneNumber,
  createEducation,
  createExperience,
  capitalizeFirstLetter
} from "../utils/studentFormUtils";


const normalizeCountry = (value) => {
  return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
};

// Added by Shweta - 2026-10-31
// Display meaningful backend validation errors instead of generic draft errors.
const getApiErrorMessage = (error, fallback) => {
  const responseData = error?.response?.data;

  if (typeof responseData === "string" && responseData.trim()) {
    return responseData;
  }

  return (
      responseData?.message ||
      responseData?.error ||
      responseData?.details ||
      error?.message ||
      fallback
  );
};

const normalizeVisaType = (value) => {
  const normalized = String(value || "").trim().toLowerCase();

  if (
      normalized === "us citizen" ||
      normalized === "us_citizen" ||
      normalized === "us-citizen"
  ) {
    return "US Citizen";
  }

  if (
      normalized === "green card" ||
      normalized === "green_card" ||
      normalized === "green-card"
  ) {
    return "Green Card";
  }

  if (normalized === "ead") {
    return "EAD";
  }

  return "";
};

const isUnitedStatesNationality = (nationalityName) => {
  if (!nationalityName) {
    return false;
  }

  const normalizedName = String(nationalityName)
      .trim()
      .toLowerCase();

  return (
      normalizedName === "united states" ||
      normalizedName === "united states of america" ||
      normalizedName === "usa" ||
      normalizedName === "u.s.a." ||
      normalizedName === "american"
  );
};

const steps = ["Personal", "Contact", "Address", "Education", "Experience", "Visa", "Documents", "Emergency", "Review"];

const SUBMITTED_STAGES = new Set(["SUBMITTED", "UNDER_REVIEW", "ENROLLED", "IN_CLASS", "COURSE_COMPLETED", "GRADUATED", "PLACED", "DROPPED"]);

const createDefaultContacts = () => [
  { personContactId: null, contactTypeId: null, contactTypeName: "PRIMARY_EMAIL", contactValue: "", isPrimary: true },
  { personContactId: null, contactTypeId: null, contactTypeName: "PRIMARY_PHONE", contactValue: "", isPrimary: true },
  { personContactId: null, contactTypeId: null, contactTypeName: "ALTERNATE_EMAIL", contactValue: "", isPrimary: false },
  { personContactId: null, contactTypeId: null, contactTypeName: "ALTERNATE_PHONE", contactValue: "", isPrimary: false }
];

const createEmptyAddress = (type) => ({
  addressId: null,
  addressTypeId: null,
  addressTypeName: type,
  addressLine1: "",
  addressLine2: "",
  country: "",
  state: "",
  city: "",
  zipcode: "",
  formattedAddress: ""
});

const createDefaultAddresses = () => [createEmptyAddress("CURRENT"), createEmptyAddress("PERMANENT")];

const createDefaultVisa = () => ({ visaId: null, visaType: "", eadType: "", otherEadType: "", visaExpiryDate: "" });


const createDefaultDocument = (documentType = "RESUME") => ({
  personDocumentId: null,
  documentType,
  fileName: "",
  file: null,
  idProofType: "",
  documentSide: ""
});

const createInitialDocuments = () => [
  createDefaultDocument("RESUME"),
  createDefaultDocument("ID_PASSPORT"),
  createDefaultDocument("EDUCATION")
];

const createDefaultEmergencyContact = () => ({
  emergencyContactId: null,
  contactName: "",
  relationship: "",
  phoneNumber: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  country: "United States",
  state: "",
  city: "",
  zipcode: ""
});

const createInitialFormData = () => ({
  candidateId: "",
  personId: "",
  currentStep: 1,
  firstName: "",
  middleName: "",
  lastName: "",
  genderId: "",
  nationalityId: "",
  birthYear: "",

  contacts: createDefaultContacts(),
  addresses: createDefaultAddresses(),
  sameAsPermanent: false,
  educations: [createEducation()],
  workExperiences: [createExperience()],
  visas: [createDefaultVisa()],
  documents: createInitialDocuments(),
  emergencyContacts: [createDefaultEmergencyContact()]
});

export default function StudentMyForm({ initialPolicies = [] }) {
  const { showToast } = useToast();
  const formRef = useRef(null);
  const saveInProgressRef = useRef(false);
  const activeSavePromiseRef = useRef(null);
  const [student, setStudent] = useState(null);
  const [application, setApplication] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [genders, setGenders] = useState([]);
  const [nationalities, setNationalities] = useState([]);
  const [formData, setFormData] = useState(createInitialFormData());
  const [emailError, setEmailError] = useState("");

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const autoSaveTimerRef = useRef(null);
  const isInitialLoadRef = useRef(true);
  const [policyPreview, setPolicyPreview] = useState(initialPolicies);
const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
const [isSubmittingConsent, setIsSubmittingConsent] = useState(false);

  useEffect(() => {
    const initData = async () => {
      const loadedNationalities = await loadPersonMasters();
      await fetchApplication(loadedNationalities);
    };
    initData();
  }, []);

  useEffect(() => {
    if (isInitialLoadRef.current || !isDirty || isSubmitted) {
      return;
    }

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      saveDraft();
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [formData, currentStep, isDirty, isSubmitted]);

  const saveApplicationData = async (stepForBackend) => {
    if (activeSavePromiseRef.current) {
      try {
        await activeSavePromiseRef.current;
      } catch (error) {
        console.warn("Previous save failed. Continuing with new save.", error);
      }
    }

    const savePromise = (async () => {
      try {
        saveInProgressRef.current = true;
        setIsSavingDraft(true);

        const data = buildApplicationFormData(stepForBackend);

        await api.put("/student/application/update", data);

        const refreshedResponse = await api.get("/student/application");
        const refreshedApplication = refreshedResponse?.data;

        if (refreshedApplication) {
          setApplication(refreshedApplication);

          const refreshedAddresses =
              buildAddressesFromApplication(refreshedApplication);

          setFormData((prev) => ({
            ...prev,
            candidateId:
                refreshedApplication?.candidateId ||
                prev.candidateId ||
                "",
            personId:
                refreshedApplication?.personId ||
                prev.personId ||
                "",
            addresses: refreshedAddresses
          }));
        }

        setIsDirty(false);

        return true;
      } finally {
        saveInProgressRef.current = false;
        setIsSavingDraft(false);
      }
    })();

    activeSavePromiseRef.current = savePromise;

    try {
      return await savePromise;
    } finally {
      if (activeSavePromiseRef.current === savePromise) {
        activeSavePromiseRef.current = null;
      }
    }
  };

  const saveDraft = async () => {
    if (isSubmitted) {
      return;
    }
    if (currentStep === 3) {
      const validationErrors = validate(3);

      if (Object.keys(validationErrors).length > 0) {
        console.debug(
            "Skipping address autosave because address is incomplete:",
            validationErrors
        );

        return;
      }
    }

    try {
      await saveApplicationData(currentStep);
    } catch (error) {
      console.error("Auto Save Error:", error);
      console.error("SERVER RESPONSE:", error?.response?.data);
    }
  };

  const loadPersonMasters = async () => {
    try {
      const [genderResponse, nationalityResponse] = await Promise.all([
        genderService.getAllGenders(),
        nationalityService.getAllNationalities()
      ]);
      const loadedGenders = genderResponse?.data || [];
      const loadedNationalities = nationalityResponse?.data || [];
      setGenders(loadedGenders);
      setNationalities(loadedNationalities);
      return loadedNationalities;
    } catch (error) {
      console.error("Student Person Master Error:", error);
      setGenders([]);
      setNationalities([]);
      return [];
    }
  };

  const fetchApplication = async (loadedNationalitiesList) => {
    try {
      const response = await api.get("/student/application");
      const masterData = response?.data;
      if (!masterData) return;

      const currentNationalities = loadedNationalitiesList || nationalities;
      const derivedPersonId = masterData?.personId || masterData?.person?.personId || "";

      setStudent({
        firstName: masterData?.firstName || "",
        middleName: masterData?.middleName || "",
        lastName: masterData?.lastName || "",
        name: [masterData?.firstName, masterData?.middleName, masterData?.lastName].filter(Boolean).join(" "),
        email: masterData?.email || "",
        personId: derivedPersonId || null,
        navbarType: "BASIC"
      });

      const stageName = masterData?.applicationStage?.applicationStageName || masterData?.applicationStage || "";
      const normalizedStage = String(stageName).trim().toUpperCase();

      const applicationIsSubmitted = SUBMITTED_STAGES.has(normalizedStage);
      setIsSubmitted(applicationIsSubmitted);
      setApplication(masterData);

      if (applicationIsSubmitted) {
        setCurrentStep(9);
      } else if (normalizedStage === "RECHECK_REQUIRED") {
        setCurrentStep(9);
      } else {
        let backendStep = Number(masterData?.currentStep ?? 1);
        if (!Number.isFinite(backendStep)) {
          backendStep = 1;
        }
        backendStep = Math.min(Math.max(backendStep, 1), 9);
        setCurrentStep(backendStep);
      }

      const contacts = buildContactsFromApplication(masterData);
      const addresses = buildAddressesFromApplication(masterData);

      const educations = Array.isArray(masterData?.educations) && masterData.educations.length > 0
          ? masterData.educations.map((edu) => ({
            educationId: edu?.educationId || null,
            qualification: edu?.qualification || "",
            instituteName: edu?.instituteName || "",
            fieldOfStudy: edu?.fieldOfStudy || "",
            passingYear: edu?.passingYear ? String(edu.passingYear) : "",
            isNew: false
          }))
          : [createEducation()];

      const rawExperiences = masterData?.workExperiences || masterData?.experiences || [];
      const workExperiences = Array.isArray(rawExperiences) && rawExperiences.length > 0
          ? rawExperiences.map((exp) => ({
            experienceId: exp?.experienceId || null,
            companyName: exp?.companyName || "",
            designation: exp?.designation || "",
            startDate: exp?.startDate ? String(exp.startDate).split("T")[0] : "",
            endDate: exp?.endDate ? String(exp.endDate).split("T")[0] : "",
            currentlyWorking: exp?.currentlyWorking === true || exp?.currentlyWorking === "true" || exp?.currentlyWorking === 1,
            skillsUsed: exp?.skillsUsed || "",
            jobDescription: exp?.jobDescription || "",
            isNew: false
          }))
          : [createExperience()];

      const fetchedNationalityId =
          masterData?.nationalityId ||
          masterData?.nationality?.nationalityId ||
          "";

      const selectedFetchedNationality = currentNationalities.find(
          (nationality) =>
              Number(nationality?.nationalityId) === Number(fetchedNationalityId)
      );

      const fetchedNationalityName =
          selectedFetchedNationality?.nationalityName ||
          masterData?.nationality?.nationalityName ||
          "";

      const fetchedIsAmerican = isUnitedStatesNationality(fetchedNationalityName);

      const rawVisa = masterData?.visaType || masterData?.visa || "";
      const normalizedMasterVisa = normalizeVisaType(rawVisa);

      const fetchedVisas =
          Array.isArray(masterData?.visas) && masterData.visas.length > 0
              ? masterData.visas.map((visa) => {
                const normalizedVisaType = normalizeVisaType(
                    visa?.visaType || visa?.visa || ""
                );

                const finalVisaType = fetchedIsAmerican
                    ? (normalizedVisaType === "US Citizen" ? "US Citizen" : "")
                    : normalizedVisaType;

                const isEAD = finalVisaType === "EAD";

                return {
                  visaId:
                      visa?.visaId ||
                      visa?.personVisaId ||
                      null,

                  visaType: finalVisaType,

                  eadType: isEAD
                      ? visa?.eadType || ""
                      : "",

                  otherEadType: isEAD
                      ? visa?.otherEadType || ""
                      : "",

                  visaExpiryDate:
                      isEAD && visa?.visaExpiryDate
                          ? String(visa.visaExpiryDate).split("T")[0]
                          : ""
                };
              })
              : [
                {
                  visaId: null,

                  visaType: fetchedIsAmerican
                      ? (normalizedMasterVisa === "US Citizen" ? "US Citizen" : "")
                      : normalizedMasterVisa,

                  eadType:
                      !fetchedIsAmerican &&
                      normalizedMasterVisa === "EAD"
                          ? masterData?.eadType || ""
                          : "",

                  otherEadType:
                      !fetchedIsAmerican &&
                      normalizedMasterVisa === "EAD"
                          ? masterData?.otherEadType || ""
                          : "",

                  visaExpiryDate:
                      !fetchedIsAmerican &&
                      normalizedMasterVisa === "EAD" &&
                      masterData?.visaExpiryDate
                          ? String(masterData.visaExpiryDate).split("T")[0]
                          : ""
                }
              ];

      const visas = fetchedVisas.length > 0 ? fetchedVisas : [createDefaultVisa()];


      const documents = Array.isArray(masterData?.documents)
          ? masterData.documents.map((doc) => {
            const type = String(doc?.documentType || "").toUpperCase();

            let idProofType = "";
            let documentSide = "";

            if (type.includes("DRIVING_LICENSE")) {
              idProofType = "DRIVING_LICENSE";
              documentSide = type.endsWith("_BACK") ? "BACK" : "FRONT";
            } else if (type.includes("PASSPORT")) {
              idProofType = "PASSPORT";
            } else if (
                type.includes("GOVERNMENT_ID") ||
                type.includes("GOVERNMENT_ISSUED")
            ) {
              idProofType = "GOVERNMENT_ID";
            }

            return {
              personDocumentId: doc?.personDocumentId || null,
              documentType: doc?.documentType || "",
              fileName: doc?.fileName || "",
              file: null,
              idProofType,
              documentSide
            };
          })
          : [];

      const hasType = (prefix) =>
          documents.some((doc) =>
              String(doc.documentType || "")
                  .toUpperCase()
                  .startsWith(prefix)
          );

      if (!hasType("RESUME")) {
        documents.unshift(createDefaultDocument("RESUME"));
      }

      if (
          !documents.some((doc) =>
              /^(ID_DRIVING_LICENSE|ID_PASSPORT|ID_GOVERNMENT_ID)/i.test(
                  doc.documentType || ""
              )
          )
      ) {
        documents.push(createDefaultDocument("ID_PASSPORT"));
      }

      if (!hasType("EDUCATION")) {
        documents.push(createDefaultDocument("EDUCATION"));
      }


      const emergencyContacts = Array.isArray(masterData?.emergencyContacts) && masterData.emergencyContacts.length > 0
          ? masterData.emergencyContacts.map((contact) => ({
            emergencyContactId: contact?.emergencyContactId || null,
            contactName: contact?.contactName || "",
            relationship: contact?.relationship || "",
            phoneNumber: contact?.phoneNumber || "",
            email: contact?.email || "",
            addressLine1: contact?.addressLine1 || "",
            addressLine2: contact?.addressLine2 || "",
            country: contact?.country || "United States",
            state: contact?.state || "",
            city: contact?.city || "",
            zipcode: contact?.zipcode || ""
          }))
          : [createDefaultEmergencyContact()];

      let birthYear = "";
      if (masterData?.birthYear) {
        birthYear = String(masterData.birthYear);
      } else if (masterData?.dateOfBirth) {
        birthYear = String(masterData.dateOfBirth).split("-")[0];
      }

      const sameAsPermanent = masterData?.sameAsPermanent === true || masterData?.sameAsPermanent === "true" || masterData?.sameAsPermanent === 1;

      setFormData({
        candidateId: masterData?.candidateId || derivedPersonId || "",
        personId: derivedPersonId,
        currentStep: Math.min(Math.max(Number(masterData?.currentStep || 1), 1), 9),
        firstName: masterData?.firstName || "",
        middleName: masterData?.middleName || "",
        lastName: masterData?.lastName || "",
        genderId: masterData?.genderId || masterData?.gender?.genderId || "",
        nationalityId: fetchedNationalityId,
        birthYear,

        contacts,
        addresses,
        sameAsPermanent,
        educations,
        workExperiences,
        visas,
        documents,
        emergencyContacts
      });

      setIsDirty(false);
      setTimeout(() => {
        isInitialLoadRef.current = false;
      }, 0);
    } catch (error) {
      console.error("Fetch Application Error:", error);
      if (error?.response?.status !== 404) {
        showToast("Unable to load student application.", "error", "Loading Failed");
      }
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setIsDirty(true);

    let updatedValue = value;

    if (
        name === "firstName" ||
        name === "middleName" ||
        name === "lastName"
    ) {
      updatedValue = capitalizeFirstLetter(value);
    }

    setFormData((prev) => {
      const nextValue = type === "checkbox" ? checked : updatedValue;

      const updatedFormData = {
        ...prev,
        [name]: nextValue
      };

      // Added by Shweta - Require explicit visa selection for US nationality
      if (name === "nationalityId") {
        const selectedNationality = nationalities.find(
            (nationality) =>
                Number(nationality?.nationalityId) === Number(updatedValue)
        );

        const nationalityName =
            selectedNationality?.nationalityName || "";

        const isAmerican =
            isUnitedStatesNationality(nationalityName);

        const currentVisa =
            prev?.visas?.[0] || createDefaultVisa();

        // If US is selected, don't silently convert Green Card/EAD
        // into US Citizen. The student must select US Citizen.
        if (isAmerican && currentVisa.visaType !== "US Citizen") {
          updatedFormData.visas = [
            {
              ...currentVisa,
              visaType: "",
              eadType: "",
              otherEadType: "",
              visaExpiryDate: ""
            }
          ];
        }
      }

      return updatedFormData;
    });

    setErrors((prev) => {
      const updatedErrors = { ...prev };

      delete updatedErrors[name];

      if (name === "nationalityId") {
        delete updatedErrors["visas.0.visaType"];
        delete updatedErrors["visas.0.eadType"];
        delete updatedErrors["visas.0.otherEadType"];
        delete updatedErrors["visas.0.visaExpiryDate"];

        delete updatedErrors["visaType"];
        delete updatedErrors["eadType"];
        delete updatedErrors["otherEadType"];
        delete updatedErrors["visaExpiryDate"];
      }

      return updatedErrors;
    });
  };

  const handleArrayChange = (arrayName, index, field, value) => {
    setIsDirty(true);

    setFormData((prev) => {
      const updated = [...(prev?.[arrayName] || [])];

      updated[index] = {
        ...(updated[index] || {}),
        [field]: value
      };

      return {
        ...prev,
        [arrayName]: updated
      };
    });
  };

  const handleContactChange = (index, field, value) => {
    setIsDirty(true);

    if (field === "contactValue" && (index === 1 || index === 3)) {
      value = String(value || "")
          .replace(/\D/g, "")
          .slice(0, 10);
    }

    handleArrayChange("contacts", index, field, value);

    if (index === 0 && field === "contactValue" && errors.email) {
      setErrors((prev) => ({ ...prev, email: null }));
    }

    if (index === 1 && field === "contactValue" && errors.phone) {
      setErrors((prev) => ({ ...prev, phone: null }));
    }
  };

  const handleAddressChange = (index, field, value) => {
    setIsDirty(true);

    let updatedValue = value;

    if (field === "zipcode") {
      updatedValue = String(value || "")
          .replace(/\D/g, "")
          .slice(0, 10);
    }

    setFormData((prev) => {
      const addresses = [...(prev?.addresses || [])];

      const updatedAddress = {
        ...(addresses[index] || {}),
        [field]: updatedValue
      };

      addresses[index] = updatedAddress;

      if (index === 0 && prev.sameAsPermanent === true) {
        const permanent = addresses[1] || {};

        addresses[1] = {
          ...updatedAddress,
          addressId: permanent.addressId ?? null,
          addressTypeId: permanent.addressTypeId ?? null,
          addressTypeName: "PERMANENT"
        };
      }

      return {
        ...prev,
        addresses
      };
    });

    const errorKey = `addresses.${index}.${field}`;

    setErrors((prev) => {
      const updatedErrors = { ...prev };

      delete updatedErrors[errorKey];

      return updatedErrors;
    });
  };

  const handleSameAsPermanent = (e) => {
    const checked = Boolean(e?.target?.checked);

    setIsDirty(true);

    setFormData((prev) => {
      const addresses = [...(prev?.addresses || [])];
      const current = addresses[0] || {};
      const permanent = addresses[1] || {};

      if (checked) {
        addresses[1] = {
          ...current,
          addressId: permanent.addressId ?? null,
          addressTypeId: permanent.addressTypeId ?? null,
          addressTypeName: "PERMANENT"
        };
      } else {
        addresses[1] = {
          addressId: permanent.addressId ?? null,
          addressTypeId: permanent.addressTypeId ?? null,
          addressTypeName: "PERMANENT",
          addressLine1: "",
          addressLine2: "",
          country: "",
          state: "",
          city: "",
          zipcode: "",
          formattedAddress: ""
        };
      }

      return {
        ...prev,
        sameAsPermanent: checked,
        addresses
      };
    });

    if (checked) {
      setErrors((prev) => {
        const updatedErrors = { ...prev };

        delete updatedErrors["addresses.1.addressLine1"];
        delete updatedErrors["addresses.1.addressLine2"];
        delete updatedErrors["addresses.1.country"];
        delete updatedErrors["addresses.1.state"];
        delete updatedErrors["addresses.1.city"];
        delete updatedErrors["addresses.1.zipcode"];
        delete updatedErrors["addresses.1.zipCode"];

        return updatedErrors;
      });
    }
  };

  const handleEducationChange = (index, field, value) => {
    setIsDirty(true);

    let updatedValue = value;

    if (field === "instituteName" || field === "fieldOfStudy") {
      if (value.length > 0) {
        updatedValue = value.charAt(0).toUpperCase() + value.slice(1);
      }
    }

    setFormData((prev) => {
      const educations = [...(prev?.educations || [])];

      educations[index] = {
        ...(educations[index] || {}),
        [field]: updatedValue
      };

      return {
        ...prev,
        educations
      };
    });

    const errorKey = `edu_${index}_${field}`;

    if (errors[errorKey]) {
      setErrors((prev) => ({
        ...prev,
        [errorKey]: null
      }));
    }
  };

  const addEducation = () => {
    setIsDirty(true);
    setFormData((prev) => ({ ...prev, educations: [...(prev?.educations || []), createEducation()] }));
  };

  const removeEducation = (index) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updated = [...(prev?.educations || [])];
      if (updated.length <= 1) return prev;
      updated.splice(index, 1);
      return { ...prev, educations: updated };
    });
  };

  const handleExperienceChange = (index, field, value) => {
    setIsDirty(true);

    let updatedValue = value;

    if (field === "companyName" || field === "designation") {
      if (value.length > 0) {
        updatedValue = value.charAt(0).toUpperCase() + value.slice(1);
      }
    }

    setFormData((prev) => {
      const experiences = [...(prev?.workExperiences || [])];

      experiences[index] = {
        ...(experiences[index] || {}),
        [field]: updatedValue
      };

      if (field === "currentlyWorking" && (value === true || value === "true")) {
        experiences[index].endDate = "";
      }

      return {
        ...prev,
        workExperiences: experiences
      };
    });

    const errorKey = `experience_${index}_${field}`;

    setErrors((prev) => {
      if (!prev?.[errorKey]) {
        return prev;
      }

      const updatedErrors = { ...prev };
      delete updatedErrors[errorKey];
      return updatedErrors;
    });
  };

  const addWorkExperience = () => {
    setIsDirty(true);
    setFormData((prev) => ({ ...prev, workExperiences: [...(prev?.workExperiences || []), createExperience()] }));
  };

  const removeExperience = (index) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updated = [...(prev?.workExperiences || [])];
      if (updated.length <= 1) return prev;
      updated.splice(index, 1);
      return { ...prev, workExperiences: updated };
    });
  };

  const handleVisaChange = (index, field, value) => {
    setIsDirty(true);

    setFormData((prev) => {
      const visas = [...(prev?.visas || [])];

      const updatedVisa = {
        ...(visas[index] || createDefaultVisa()),
        [field]: value
      };

      if (field === "visaType") {
        if (value === "US Citizen" || value === "Green Card") {
          updatedVisa.eadType = "";
          updatedVisa.otherEadType = "";
          updatedVisa.visaExpiryDate = "";
        }

        if (value === "EAD") {
          updatedVisa.visaExpiryDate = updatedVisa.visaExpiryDate || "";
        }
      }

      if (field === "eadType" && value !== "Other") {
        updatedVisa.otherEadType = "";
      }

      visas[index] = updatedVisa;

      return {
        ...prev,
        visas
      };
    });

    setErrors((prev) => {
      const updatedErrors = { ...prev };

      delete updatedErrors[`visas.${index}.${field}`];

      if (index === 0) {
        delete updatedErrors[field];

        if (field === "visaType") {
          delete updatedErrors.eadType;
          delete updatedErrors.otherEadType;
          delete updatedErrors.visaExpiryDate;

          delete updatedErrors["visas.0.eadType"];
          delete updatedErrors["visas.0.otherEadType"];
          delete updatedErrors["visas.0.visaExpiryDate"];
        }

        if (field === "eadType") {
          delete updatedErrors.otherEadType;
          delete updatedErrors["visas.0.otherEadType"];
        }
      }

      return updatedErrors;
    });
  };

  const addVisa = () => {
    setIsDirty(true);
    setFormData((prev) => ({ ...prev, visas: [...(prev?.visas || []), createDefaultVisa()] }));
  };

  const removeVisa = (index) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updated = [...(prev?.visas || [])];
      if (updated.length <= 1) return prev;
      updated.splice(index, 1);
      return { ...prev, visas: updated };
    });
  };

  const handleDocumentChange = (index, field, value) => {
    setIsDirty(true);

    setFormData((prev) => {
      const documents = [...(prev?.documents || [])];

      documents[index] = {
        ...(documents[index] || {}),
        [field]: value
      };

      return {
        ...prev,
        documents
      };
    });

    setErrors((prev) => {
      if (!prev?.documents) {
        return prev;
      }

      const updatedErrors = { ...prev };
      delete updatedErrors.documents;
      return updatedErrors;
    });
  };



  const addDocument = (requestedType = "EDUCATION") => {
    setIsDirty(true);

    setFormData((prev) => {
      const documents = [...(prev.documents || [])];
      const type = String(requestedType || "EDUCATION").toUpperCase();

      const prefix = type.startsWith("RESUME")
          ? "RESUME"
          : type.startsWith("EDUCATION")
              ? "EDUCATION"
              : type.startsWith("ID_")
                  ? type
                  : "EDUCATION";

      const count = documents.filter((doc) =>
          String(doc.documentType || "").toUpperCase() === prefix ||
          String(doc.documentType || "").toUpperCase().startsWith(`${prefix}_`)
      ).length;

      const uniqueType = count === 0 ? prefix : `${prefix}_${count + 1}`;

      documents.push(createDefaultDocument(uniqueType));

      return { ...prev, documents };
    });
  };


  const addDrivingLicenseBack = () => {
    setIsDirty(true);

    setFormData((prev) => {
      const documents = [...(prev.documents || [])];

      if (
          documents.some(
              (doc) => doc.documentType === "ID_DRIVING_LICENSE_BACK"
          )
      ) {
        return prev;
      }

      documents.push({
        ...createDefaultDocument("ID_DRIVING_LICENSE_BACK"),
        idProofType: "DRIVING_LICENSE",
        documentSide: "BACK"
      });

      return { ...prev, documents };
    });
  };


  const removeDocument = (index) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updated = [...(prev?.documents || [])];
      updated.splice(index, 1);
      return { ...prev, documents: updated };
    });
  };

  // Added by Shweta - 2026-10-31
// Validate document size and type with document-specific error messages.
  const handleDocumentFileChange = (index, e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;

    const document = formData?.documents?.[index] || {};
    const documentType = String(document?.documentType || "").toUpperCase();

    let documentLabel = "Document";

    if (documentType.startsWith("RESUME")) {
      documentLabel = "Resume";
    } else if (documentType.startsWith("ID_")) {
      documentLabel = "ID Proof";
    } else if (documentType.startsWith("EDUCATION")) {
      documentLabel = "Education document";
    }

    const maxFileSize = 5 * 1024 * 1024;

    if (file.size > maxFileSize) {
      showToast(
          `${documentLabel} file size must not exceed 5 MB.`,
          "error",
          "File Size Exceeded"
      );

      e.target.value = "";
      return;
    }

    // Added by Shweta - 2026-10-31
    // Resume must be PDF; other documents support PDF, images and Word files.
    const isResume = documentType.startsWith("RESUME");

    const allowedTypes = isResume
        ? ["application/pdf"]
        : [
          "application/pdf",
          "image/jpeg",
          "image/png",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ];

    if (!allowedTypes.includes(file.type)) {
      showToast(
          isResume
              ? "Resume must be uploaded in PDF format only."
              : `${documentLabel}: Only PDF, JPG, JPEG, PNG, DOC and DOCX files are allowed.`,
          "error",
          "Invalid File Type"
      );

      e.target.value = "";
      return;
    }

    setIsDirty(true);

    setFormData((prev) => {
      const documents = [...(prev?.documents || [])];

      documents[index] = {
        ...(documents[index] || {}),
        fileName: file.name,
        file
      };

      return { ...prev, documents };
    });

    setErrors((prev) => {
      if (!prev?.documents) return prev;

      const updatedErrors = { ...prev };
      delete updatedErrors.documents;
      return updatedErrors;
    });
  };

  const handleEmergencyContactChange = (index, field, value) => {
    setIsDirty(true);

    if (field === "phoneNumber" || field === "zipcode") {
      value = String(value || "")
          .replace(/\D/g, "")
          .slice(0, 10);
    }

    handleArrayChange(
        "emergencyContacts",
        index,
        field,
        value
    );

    const errorKey = `emergency_${index}_${field}`;

    setErrors((prev) => {
      const updatedErrors = { ...prev };

      delete updatedErrors[errorKey];


      return updatedErrors;
    });
  };


  const replaceIdProofType = (value) => {
    setIsDirty(true);

    setFormData((prev) => {
      const documents = (prev.documents || []).filter((doc) => {
        const type = String(doc.documentType || "").toUpperCase();
        return !(
            type.startsWith("ID_") ||
            type === "PASSPORT" ||
            type === "DRIVING LICENSE"
        );
      });

      if (value === "DRIVING_LICENSE") {
        documents.push(
            {
              ...createDefaultDocument("ID_DRIVING_LICENSE_FRONT"),
              idProofType: value,
              documentSide: "FRONT"
            },
            {
              ...createDefaultDocument("ID_DRIVING_LICENSE_BACK"),
              idProofType: value,
              documentSide: "BACK"
            }
        );
      } else {
        documents.push(
            createDefaultDocument(
                value === "PASSPORT" ? "ID_PASSPORT" : "ID_GOVERNMENT_ID"
            )
        );
      }

      return { ...prev, documents };
    });
  };

  const validate = (step = currentStep) => {
    const validationErrors = {};

    const primaryEmail = formData?.contacts?.[0]?.contactValue || "";
    const primaryPhone = formData?.contacts?.[1]?.contactValue || "";
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = String(primaryPhone).replace(/\D/g, "");

    if (step === 1) {
      if (!formData?.firstName?.trim()) {
        validationErrors.firstName = "First Name is required";
      }

      if (!formData?.lastName?.trim()) {
        validationErrors.lastName = "Last Name is required";
      }

      if (!formData?.genderId) {
        validationErrors.genderId = "Gender is required";
      }

      if (!formData?.nationalityId) {
        validationErrors.nationalityId = "Nationality is required";
      }
    }

    if (step === 2) {
      if (!primaryEmail.trim()) {
        validationErrors.email = "Email is required";
      } else if (!emailPattern.test(primaryEmail)) {
        validationErrors.email = "Please enter a valid email";
      }

      if (!primaryPhone) {
        validationErrors.phone = "Phone number is required";
      } else if (phoneDigits.length !== 10) {
        validationErrors.phone = "Phone must contain 10 digits";
      }
    }

    if (step === 3) {
      const current = formData?.addresses?.[0] || {};
      const permanent = formData?.addresses?.[1] || {};

      if (!current?.addressLine1?.trim()) {
        validationErrors["addresses.0.addressLine1"] = "Street Address Line 1 is required";
      }

      if (!current?.country?.trim()) {
        validationErrors["addresses.0.country"] = "Country is required";
      }

      if (!current?.state?.trim()) {
        validationErrors["addresses.0.state"] = "State is required";
      }

      if (!current?.city?.trim()) {
        validationErrors["addresses.0.city"] = "City is required";
      }

      const currentZip = String(current?.zipcode || current?.zipCode || "").replace(/\D/g, "");

      if (!currentZip || currentZip.length < 5) {
        validationErrors["addresses.0.zipcode"] = "Current Zip Code must contain at least 5 digits";
      }

      if (formData?.sameAsPermanent !== true) {
        if (!permanent?.addressLine1?.trim()) {
          validationErrors["addresses.1.addressLine1"] = "Permanent Address Line 1 is required";
        }

        if (!permanent?.country?.trim()) {
          validationErrors["addresses.1.country"] = "Permanent Country is required";
        }

        if (!permanent?.state?.trim()) {
          validationErrors["addresses.1.state"] = "Permanent State is required";
        }

        if (!permanent?.city?.trim()) {
          validationErrors["addresses.1.city"] = "Permanent City is required";
        }

        const permanentZip = String(permanent?.zipcode || permanent?.zipCode || "").replace(/\D/g, "");

        if (!permanentZip || permanentZip.length < 5) {
          validationErrors["addresses.1.zipcode"] = "Permanent Zip Code must contain at least 5 digits";
        }
      }
    }

    if (step === 4) {
      (formData?.educations || []).forEach((education, index) => {
        if (!education?.qualification?.trim()) {
          validationErrors[`edu_${index}_qualification`] = "Qualification is required";
        }

        if (!education?.instituteName?.trim()) {
          validationErrors[`edu_${index}_instituteName`] = "Institute name is required";
        }

        if (!education?.fieldOfStudy?.trim()) {
          validationErrors[`edu_${index}_fieldOfStudy`] = "Field of study is required";
        }

        if (!education?.passingYear) {
          validationErrors[`edu_${index}_passingYear`] = "Passing year is required";
        }
      });
    }

    if (step === 5) {
      (formData?.workExperiences || []).forEach((experience, index) => {
        const hasAnyValue =
            experience?.companyName?.trim() ||
            experience?.designation?.trim() ||
            experience?.startDate ||
            experience?.endDate ||
            experience?.skillsUsed?.trim() ||
            experience?.jobDescription?.trim();

        if (!hasAnyValue) {
          return;
        }

        if (experience?.companyName && experience.companyName.length > 150) {
          validationErrors[`experience_${index}_companyName`] = "Company name cannot exceed 150 characters";
        }

        if (experience?.designation && experience.designation.length > 150) {
          validationErrors[`experience_${index}_designation`] = "Designation cannot exceed 150 characters";
        }

        if (
            experience?.startDate &&
            experience?.endDate &&
            !experience?.currentlyWorking &&
            experience.startDate > experience.endDate
        ) {
          validationErrors[`experience_${index}_endDate`] = "End date cannot be before start date";
        }
      });
    }

    if (step === 6) {
      const primaryVisa = formData?.visas?.[0] || {};

      const selectedNationality = nationalities.find(
          (nationality) =>
              Number(nationality?.nationalityId) ===
              Number(formData?.nationalityId)
      );

      const nationalityName =
          selectedNationality?.nationalityName || "";

      const isAmerican =
          isUnitedStatesNationality(nationalityName);

      if (!formData?.nationalityId) {
        validationErrors.nationalityId =
            "Nationality is required";
      }

      if (!primaryVisa?.visaType) {
        validationErrors.visaType =
            "Visa Type is required";
      }

      // Added by Shweta
      // Added by Shweta - Validate only an explicitly selected visa
      if (
          isAmerican &&
          primaryVisa?.visaType &&
          primaryVisa.visaType !== "US Citizen"
      ) {
        validationErrors.visaType =
            "For United States nationality, select US Citizen";
      }

      if (primaryVisa?.visaType === "EAD") {
        if (!primaryVisa?.eadType?.trim()) {
          validationErrors.eadType =
              "Type of EAD is required";
        }

        if (
            primaryVisa?.eadType === "Other" &&
            !primaryVisa?.otherEadType?.trim()
        ) {
          validationErrors.otherEadType =
              "Please specify EAD Type";
        }

        if (!primaryVisa?.visaExpiryDate) {
          validationErrors.visaExpiryDate =
              "Visa Expiry is required";
        }
      }
    }


    if (step === 7) {

      // const documents = formData?.documents || [];

      // const isUploaded = (doc) =>
      //     Boolean(doc?.file || doc?.personDocumentId);

      // const hasDocument = (type) =>
      //     documents.some(
      //         (doc) =>
      //             String(doc?.documentType || "").toUpperCase() === type &&
      //             isUploaded(doc)
      //     );

      // const hasResume = hasDocument("RESUME");
      // const hasPassport = hasDocument("ID_PASSPORT");
      // const hasGovernmentId = hasDocument("ID_GOVERNMENT_ID");

      // const hasDrivingFront =
      //     hasDocument("ID_DRIVING_LICENSE_FRONT");

      // const hasDrivingBack =
      //     hasDocument("ID_DRIVING_LICENSE_BACK");

      // if (!hasResume) {
      //     validationErrors.documents =
      //         "Resume is mandatory. Please upload your Resume.";

      // } else if (hasDrivingFront && !hasDrivingBack) {
      //     validationErrors.documents =
      //         "Please upload the Back Image of your Driving License.";

      // } else if (hasDrivingBack && !hasDrivingFront) {
      //     validationErrors.documents =
      //         "Please upload the Front Image of your Driving License.";

      // } else if (
      //     !hasPassport &&
      //     !hasGovernmentId &&
      //     !(hasDrivingFront && hasDrivingBack)
      // ) {
      //     validationErrors.documents =
      //         "ID Proof is mandatory. Please upload your ID Proof.";
      // }
    }


    if (step === 8) {
      const emergencyContacts = formData?.emergencyContacts || [];

      if (emergencyContacts.length === 0) {
        validationErrors.emergencyContacts = "At least one emergency contact is required";
      }

      emergencyContacts.forEach((contact, index) => {
        if (!contact?.contactName?.trim()) {
          validationErrors[`emergency_${index}_contactName`] = "Contact name is required";
        }

        if (!contact?.relationship?.trim()) {
          validationErrors[`emergency_${index}_relationship`] = "Relationship is required";
        }

        const phone = String(contact?.phoneNumber || "").replace(/\D/g, "");

        if (!phone) {
          validationErrors[`emergency_${index}_phoneNumber`] = "Phone number is required";
        } else if (phone.length !== 10) {
          validationErrors[`emergency_${index}_phoneNumber`] = "Phone must contain exactly 10 digits";
        }

        // Added by Shweta - 2026-10-21
// Prevent duplicate primary and emergency phone numbers.
        const primaryPhoneDigits = String(
            formData?.contacts?.find(
                (item) => item?.contactTypeName === "PRIMARY_PHONE"
            )?.contactValue ??
            formData?.contacts?.[1]?.contactValue ??
            ""
        ).replace(/\D/g, "");

        if (
            phone.length === 10 &&
            primaryPhoneDigits.length === 10 &&
            phone === primaryPhoneDigits
        ) {
          validationErrors[`emergency_${index}_phoneNumber`] =
              "Emergency phone number must be different from your primary phone number.";
        }

        if (!contact?.addressLine1?.trim()) {
          validationErrors[`emergency_${index}_addressLine1`] = "Address Line 1 is required";
        }

        if (!contact?.country?.trim()) {
          validationErrors[`emergency_${index}_country`] =
              "Country is required";
        } else {
          const currentCountry = normalizeCountry(
              formData?.addresses?.[0]?.country
          );

          const emergencyCountry = normalizeCountry(
              contact.country
          );

          if (
              currentCountry &&
              emergencyCountry &&
              currentCountry !== emergencyCountry
          ) {
            validationErrors[`emergency_${index}_country`] =
                "Emergency contact country must match your current address country.";
          }
        }

        if (!contact?.state?.trim()) {
          validationErrors[`emergency_${index}_state`] = "State is required";
        }

        if (!contact?.city?.trim()) {
          validationErrors[`emergency_${index}_city`] = "City is required";
        }

        const zipcode = String(contact?.zipcode || "").replace(/\D/g, "");

        if (!zipcode) {
          validationErrors[`emergency_${index}_zipcode`] = "Zip Code is required";
        } else if (zipcode.length < 5) {
          validationErrors[`emergency_${index}_zipcode`] = "Zip Code must contain at least 5 digits";
        }

        if (contact?.email?.trim() && !emailPattern.test(contact.email)) {
          validationErrors[`emergency_${index}_email`] = "Enter a valid email";
        }
      });
    }

    return validationErrors;
  };

  const buildApplicationFormData = (stepForBackend) => {
    const data = new FormData();
    data.append("sameAsPermanent", String(Boolean(formData?.sameAsPermanent)));

    const permanent = formData?.addresses?.[1] || {};
    const primaryEmail = formData?.contacts?.[0]?.contactValue || "";
    const primaryPhone = formData?.contacts?.[1]?.contactValue || "";
    const alternateEmail = formData?.contacts?.[2]?.contactValue || "";
    const alternatePhone = formData?.contacts?.[3]?.contactValue || "";
    const visa = formData?.visas?.[0] || {};

    const legacyFields = {
      candidateId: formData?.candidateId,
      personId: formData?.personId,
      firstName: formData?.firstName,
      middleName: formData?.middleName,
      lastName: formData?.lastName,
      genderId: formData?.genderId,
      nationalityId: formData?.nationalityId,
      birthYear: formData?.birthYear,

      email: primaryEmail,
      phone: primaryPhone,
      alternateEmail,
      alternatePhone,
      addressLine: permanent?.addressLine1,
      addressLine2: permanent?.addressLine2,
      country: permanent?.country,
      state: permanent?.state,
      city: permanent?.city,
      zipCode: permanent?.zipcode
      // visaType: visa?.visaType,
      // eadType: visa?.eadType,
      // otherEadType: visa?.otherEadType,
      // visaExpiryDate: visa?.visaExpiryDate
    };

    Object.entries(legacyFields).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") return;
      if (key === "phone" || key === "alternatePhone") {
        data.append(key, String(value).replace(/\D/g, ""));
      } else {
        data.append(key, String(value));
      }
    });


    // Added by Shweta - 2026-10-21
    // Send legacy Visa fields only after the Visa step has been completed.
    if (Number(stepForBackend) >= 7) {
      if (visa?.visaType) {
        data.append("visaType", String(visa.visaType));
      }

      if (visa?.eadType) {
        data.append("eadType", String(visa.eadType));
      }

      if (visa?.otherEadType) {
        data.append("otherEadType", String(visa.otherEadType));
      }

      if (visa?.visaExpiryDate) {
        data.append("visaExpiryDate", String(visa.visaExpiryDate));
      }
    }


    (formData?.contacts || []).forEach((contact, index) => {
      Object.entries(contact || {}).forEach(([field, value]) => {
        if (value === null || value === undefined || value === "") return;
        let finalValue = value;
        if (field === "contactValue") {
          const type = contact?.contactTypeName;
          if (type === "PRIMARY_PHONE" || type === "ALTERNATE_PHONE") finalValue = String(value).replace(/\D/g, "");
        }
        data.append(`contacts[${index}].${field}`, String(finalValue));
      });
    });

    (formData?.addresses || []).forEach((address, index) => {
      if (!address) return;

      const addressPayload = {
        addressId: address?.addressId,
        addressTypeId: address?.addressTypeId,
        addressTypeName: address?.addressTypeName,
        addressLine1: address?.addressLine1,
        addressLine2: address?.addressLine2,
        city: address?.city,
        state: address?.state,
        country: address?.country,
        zipCode: address?.zipcode || address?.zipCode
      };

      Object.entries(addressPayload).forEach(([field, value]) => {
        if (value !== null && value !== undefined && value !== "") {
          data.append(`addresses[${index}].${field}`, String(value));
        }
      });
    });

    (formData?.educations || []).forEach((education, index) => {
      Object.entries(education || {}).forEach(([field, value]) => {
        if (value === null || value === undefined || value === "") return;
        data.append(`educations[${index}].${field}`, String(value));
      });
    });

    (formData?.workExperiences || []).forEach((experience, index) => {
      Object.entries(experience || {}).forEach(([field, value]) => {
        if (value === null || value === undefined || value === "") return;
        data.append(`workExperiences[${index}].${field}`, String(value));
      });
    });


    // Added by Shweta - 2026-10-21
    // Do not send registration/stale Visa data during earlier draft steps.
    if (Number(stepForBackend) >= 7) {
      (formData?.visas || []).forEach((visaItem, index) => {
        Object.entries(visaItem || {}).forEach(([field, value]) => {
          if (value === null || value === undefined || value === "") {
            return;
          }

          data.append(`visas[${index}].${field}`, String(value));
        });
      });
    }


    (formData?.documents || []).forEach((document, index) => {
      if (!document) return;

      const hasDocument =
          document.personDocumentId ||
          document.file instanceof File ||
          document.fileName;

      if (!hasDocument) return;

      if (document.personDocumentId) {
        data.append(`documents[${index}].personDocumentId`, String(document.personDocumentId));
      }

      if (document.documentType?.trim()) {
        data.append(`documents[${index}].documentType`, document.documentType.trim());
      }

      if (document.fileName) {
        data.append(`documents[${index}].fileName`, document.fileName);
      }

      if (document.file instanceof File) {
        data.append("documentFiles", document.file, document.file.name);
        data.append("documentFileIndexes", String(index));
      }
    });

    (formData?.emergencyContacts || []).forEach((contact, index) => {
      if (!contact) return;

      const hasEmergencyData =
          contact?.contactName?.trim() || contact?.relationship?.trim() || contact?.phoneNumber?.trim() || contact?.email?.trim();
      if (!hasEmergencyData) return;

      const phone = String(contact?.phoneNumber || "").replace(/\D/g, "");
      const isComplete = contact?.contactName?.trim() && contact?.relationship?.trim() && phone.length === 10;
      if (!isComplete) return;

      Object.entries(contact).forEach(([field, value]) => {
        if (value === null || value === undefined || value === "") return;
        let finalValue = value;
        if (field === "phoneNumber") finalValue = String(value).replace(/\D/g, "");
        data.append(`emergencyContacts[${index}].${field}`, String(finalValue));
      });
    });

    const safeBackendStep = Math.min(Math.max(Number(stepForBackend || 1), 1), 9);
    data.set("currentStep", String(safeBackendStep));

    return data;
  };

  const scrollToFirstError = () => {
    setTimeout(() => {
      const firstError = formRef.current?.querySelector(".invalid-field");
      if (firstError) firstError.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const nextStep = async () => {
    if (currentStep >= steps.length) return;

    const validationErrors = validate(currentStep);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      scrollToFirstError();
      return;
    }

    setErrors({});
    const next = currentStep + 1;

    try {
      await saveApplicationData(next);
      setCurrentStep(next);
    } catch (error) {
      console.error("Draft Save Error:", error);
      console.error("SERVER RESPONSE:", error?.response?.data);

      showToast(
          getApiErrorMessage(
              error,
              "Unable to save your application. Please check your documents and try again."
          ),
          "error",
          "Draft Save Failed"
      );
    }
  };

  const previousStep = () => {
    if (currentStep <= 1) return;
    setCurrentStep((prev) => prev - 1);
    setErrors({});
  };

  const handleStepClick = (step) => {
    if (step <= currentStep) {
      setCurrentStep(step);
      setErrors({});
    }
  };

const handleSubmit = async (e) => {

    if (e) e.preventDefault();

    // The policy review screen must supply both snapshots.
    if (!Array.isArray(initialPolicies) || initialPolicies.length !== 2) {

        showToast(
            "Required policy documents are unavailable. Please restart the application.",
            "error",
            "Policy Review Required"
        );

        return;
    }

    // Validate all eight application sections.
    for (let i = 1; i <= 8; i++) {

        const validationErrors = validate(i);

        if (Object.keys(validationErrors).length > 0) {

            setErrors(validationErrors);
            setCurrentStep(i);
            scrollToFirstError();

            return;
        }
    }

    try {

        // Save the latest draft before opening final consent.
        await saveApplicationData(8);

        setPolicyPreview(initialPolicies);
        setIsPolicyModalOpen(true);

    } catch (error) {

        console.error("Application draft save failed:", error);

        showToast(
            getApiErrorMessage(
                error,
                "Unable to save your application. Please try again."
            ),
            "error",
            "Draft Save Failed"
        );
    }
};

const confirmPolicyConsent = async () => {

    if (isSubmittingConsent) return;

    if (!Array.isArray(policyPreview) || policyPreview.length !== 2) {
        showToast(
            "Both policy documents are required.",
            "error",
            "Consent Required"
        );
        return;
    }

    try {

        setIsSubmittingConsent(true);

        const policyAcceptances = policyPreview.map(policy => ({
            policyVersionId: policy.policyVersionId,
            contentSha256: policy.contentSha256
        }));

        await studentPolicyService.submitWithConsent(
            policyAcceptances
        );

        setIsPolicyModalOpen(false);
        setIsDirty(false);
        setIsSubmitted(true);

        showToast(
            "Your application has been submitted successfully.",
            "success",
            "Application Submitted"
        );

        await fetchApplication();

    } catch (error) {

        console.error("Final submission failed:", error);

        // The active policy may have changed after the preview.
        if (error.response?.status === 409) {

            try {

                const latestResponse =
                    await studentPolicyService.getActivePolicies();

                const latestPolicies =
                    latestResponse.data?.policies ||
                    latestResponse.data;

                if (
                    Array.isArray(latestPolicies) &&
                    latestPolicies.length === 2
                ) {

                    setPolicyPreview(latestPolicies);

                    showToast(
                        "A policy has been updated. Please review the latest policy versions before submitting.",
                        "warning",
                        "Policy Updated"
                    );

                }

            } catch (refreshError) {

                console.error(
                    "Latest policy refresh failed:",
                    refreshError
                );

                showToast(
                    "Unable to refresh the latest policies. Please try again.",
                    "error",
                    "Policy Refresh Failed"
                );
            }

        } else {

            showToast(
                getApiErrorMessage(
                    error,
                    "Unable to submit your application."
                ),
                "error",
                "Submission Failed"
            );
        }

    } finally {

        setIsSubmittingConsent(false);
    }
};

  if (!student) return <h2>Loading...</h2>;

  return (
      <StudentLayout student={student}>
        <div className="add-employee-page">


          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <EmployeeStepper steps={steps} currentStep={currentStep} setCurrentStep={handleStepClick} />

            {currentStep <= 8 && (
                <MainRegistrationForm
                    formData={formData}
                    setFormData={setFormData}
                    currentStep={currentStep}
                    setCurrentStep={setCurrentStep}
                    genders={genders}
                    nationalities={nationalities}
                    emailError={emailError}
                    setEmailError={setEmailError}
                    handleChange={handleChange}
                    handleArrayChange={handleArrayChange}
                    handleContactChange={handleContactChange}
                    handleAddressChange={handleAddressChange}
                    handleSameAsPermanent={handleSameAsPermanent}
                    handleEducationChange={handleEducationChange}
                    handleExperienceChange={handleExperienceChange}
                    handleVisaChange={handleVisaChange}
                    handleDocumentChange={handleDocumentChange}
                    handleDocumentFileChange={handleDocumentFileChange}
                    handleEmergencyContactChange={handleEmergencyContactChange}
                    addEducation={addEducation}
                    removeEducation={removeEducation}
                    addWorkExperience={addWorkExperience}
                    removeExperience={removeExperience}
                    addVisa={addVisa}
                    removeVisa={removeVisa}
                    addDocument={addDocument}
                    removeDocument={removeDocument}
                    replaceIdProofType={replaceIdProofType}
                    isUpdate={false}
                    showNavigation={false}
                    errors={errors}
                />
            )}

            {currentStep === 9 && (
                <StudentReviewSection
                    formData={formData}
                    genders={genders}
                    nationalities={nationalities}
                       policies={policyPreview}
                    setCurrentStep={setCurrentStep}
                    status={
                        application?.applicationStage?.applicationStageName ||
                        application?.applicationStage ||
                        ""
                    }
                    recheckReason={application?.recheckReason || ""}
                    isSubmitted={isSubmitted}
                />
            )}
          
           
            {!isSubmitted && (
                <div className="wizard-buttons" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", marginTop: "30px", gap: "15px" }}>
                  <button type="button" disabled={currentStep === 1} onClick={previousStep}>← Previous</button>
                  {currentStep < steps.length && <button type="button" onClick={nextStep}>Next →</button>}
                 {currentStep === steps.length && (
    <button
        type="submit"
        disabled={isSavingDraft}
        style={{
          padding: "12px 25px",
          border: "none",
          borderRadius: "9px",
          background: !isSavingDraft ? "#2457a7" : "#94a3b8",
          color: "#ffffff",
          fontSize: "14px",
          fontWeight: 700,
          cursor: !isSavingDraft ? "pointer" : "not-allowed",
          boxShadow: !isSavingDraft
              ? "0 4px 10px rgba(36, 87, 167, 0.18)"
              : "none",
          transition: "all 0.2s ease"
        }}
    >
      {isSavingDraft ? "Saving..." : "Submit Application"}
    </button>
)}
                
                </div>
            )}
          </form>
    

          {isPolicyModalOpen && (
              <FinalPolicyConsentModal
                  key={policyPreview
                      .map((p) => `${p.policyVersionId}:${p.contentSha256}`)
                      .join("-")}
                  policies={policyPreview}
                  loading={isSubmittingConsent}
                  onClose={() => {
                    if (!isSubmittingConsent) {
                      setIsPolicyModalOpen(false);
                    }
                  }}
                  onConfirm={confirmPolicyConsent}
              />
          )}
        </div>
      </StudentLayout>
       
  );
}

function buildContactsFromApplication(masterData) {
  return [
    {
      personContactId: masterData?.emailContactId || null,
      contactTypeId: masterData?.emailContactTypeId || null,
      contactTypeName: "PRIMARY_EMAIL",
      contactValue: masterData?.email || "",
      isPrimary: true
    },
    {
      personContactId: masterData?.phoneContactId || null,
      contactTypeId: masterData?.phoneContactTypeId || null,
      contactTypeName: "PRIMARY_PHONE",
      contactValue: String(masterData?.phone || "").replace(/\D/g, ""),
      isPrimary: true
    },
    {
      personContactId: masterData?.alternateEmailContactId || null,
      contactTypeId: masterData?.alternateEmailContactTypeId || null,
      contactTypeName: "ALTERNATE_EMAIL",
      contactValue: masterData?.alternateEmail || "",
      isPrimary: false
    },
    {
      personContactId: masterData?.alternatePhoneContactId || null,
      contactTypeId: masterData?.alternatePhoneContactTypeId || null,
      contactTypeName: "ALTERNATE_PHONE",
      contactValue: String(masterData?.alternatePhone || "").replace(/\D/g, ""),
      isPrimary: false
    }
  ];
}

function buildAddressesFromApplication(masterData) {
  const backendAddresses = Array.isArray(masterData?.addresses)
      ? masterData.addresses
      : [];

  const getAddressType = (address) =>
      String(
          address?.addressTypeName ||
          address?.addressType ||
          ""
      )
          .trim()
          .toUpperCase();


  const currentFromArray =
      backendAddresses.find(
          (address) => getAddressType(address) === "CURRENT"
      ) || {};

  const permanentFromArray =
      backendAddresses.find(
          (address) => getAddressType(address) === "PERMANENT"
      ) || {};

  const currentZip =
      currentFromArray?.zipCode ||
      currentFromArray?.zipcode ||
      masterData?.currentZipcode ||
      masterData?.currentZipCode ||
      masterData?.zipcode ||
      masterData?.zipCode ||
      "";

  const permanentZip =
      permanentFromArray?.zipCode ||
      permanentFromArray?.zipcode ||
      masterData?.permanentZipcode ||
      masterData?.permanentZipCode ||
      "";

  /*
   * CURRENT ADDRESS
   */
  const current = {
    addressId:
        currentFromArray?.addressId ||
        masterData?.currentAddressId ||
        null,

    addressTypeId:
        currentFromArray?.addressTypeId ||
        masterData?.currentAddressTypeId ||
        null,

    addressTypeName: "CURRENT",

    addressLine1:
        currentFromArray?.addressLine1 ||
        currentFromArray?.addressLine ||
        masterData?.currentAddressLine1 ||
        masterData?.addressLine1 ||
        masterData?.addressLine ||
        "",

    addressLine2:
        currentFromArray?.addressLine2 ||
        masterData?.currentAddressLine2 ||
        masterData?.addressLine2 ||
        "",

    country:
        currentFromArray?.country ||
        masterData?.currentCountry ||
        masterData?.country ||
        "",

    state:
        currentFromArray?.state ||
        masterData?.currentState ||
        masterData?.state ||
        "",

    city:
        currentFromArray?.city ||
        masterData?.currentCity ||
        masterData?.city ||
        "",

    zipcode: currentZip,
    zipCode: currentZip
  };

  const permanent = {
    addressId:
        permanentFromArray?.addressId ||
        masterData?.permanentAddressId ||
        null,

    addressTypeId:
        permanentFromArray?.addressTypeId ||
        masterData?.permanentAddressTypeId ||
        null,

    addressTypeName: "PERMANENT",

    addressLine1:
        permanentFromArray?.addressLine1 ||
        permanentFromArray?.addressLine ||
        "",

    addressLine2:
        permanentFromArray?.addressLine2 ||
        "",

    country:
        permanentFromArray?.country ||
        "",

    state:
        permanentFromArray?.state ||
        "",

    city:
        permanentFromArray?.city ||
        "",

    zipcode: permanentZip,
    zipCode: permanentZip
  };

  return [current, permanent];

}