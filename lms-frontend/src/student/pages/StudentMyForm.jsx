import React, { useEffect, useRef, useState } from "react";
import "../../employee/styles/employeefrom.css";
import api from "../../api/axios";
import genderService from "../../person/services/genderService";
import nationalityService from "../../person/services/nationalityService";
import StudentLayout from "../layouts/StudentLayout";
import MainRegistrationForm from "../../shared/registration/MainRegistrationForm";
import StudentReviewSection from "../components/StudentReviewSection";
import EmployeeStepper from "../../employee/components/EmployeeStepper";
import { useToast } from "../../shared/components/ToastContext";
import {
  formatPhoneNumber,
  mapVisaNameToValue,
  createEducation,
  createExperience,
  capitalizeFirstLetter
} from "../utils/studentFormUtils";

const visaOptions = [
  { visaId: "US_CITIZEN", visaName: "US Citizen" },
  { visaId: "GREEN_CARD", visaName: "Green Card" },
  { visaId: "EAD", visaName: "EAD" }
];

const steps = ["Personal", "Contact", "Address", "Education", "Experience", "Visa", "Documents", "Emergency", "Review"];

const SUBMITTED_STAGES = new Set(["SUBMITTED", "UNDER_REVIEW", "ENROLLED", "ACTIVE", "COURSE_COMPLETED", "PLACED", "DROPPED"]);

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
  houseNumber: "",
  addressLine1: "",
  addressLine2: "",
  country: "",
  state: "",
  city: "",
  zipcode: "",
  formattedAddress: ""
});

const createDefaultAddresses = () => [createEmptyAddress("PERMANENT"), createEmptyAddress("CURRENT")];

const createDefaultVisa = () => ({ visaId: null, visaType: "", eadType: "", otherEadType: "", visaExpiryDate: "" });

const createDefaultEmergencyContact = () => ({
  emergencyContactId: null,
  contactName: "",
  relationship: "",
  phoneNumber: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  country: "",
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
  isMarried: false,
  contacts: createDefaultContacts(),
  addresses: createDefaultAddresses(),
  sameAsPermanent: false,
  educations: [createEducation()],
  workExperiences: [createExperience()],
  visas: [createDefaultVisa()],
  documents: [],
  emergencyContacts: [createDefaultEmergencyContact()]
});

export default function StudentMyForm() {
  const { showToast } = useToast();
  const formRef = useRef(null);

  const [student, setStudent] = useState(null);
  const [application, setApplication] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [genders, setGenders] = useState([]);
  const [nationalities, setNationalities] = useState([]);
  const [formData, setFormData] = useState(createInitialFormData());
  const [resume, setResume] = useState(null);
  const [idProof, setIdProof] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    fetchApplication();
    loadPersonMasters();
  }, []);

  const loadPersonMasters = async () => {
    try {
      const [genderResponse, nationalityResponse] = await Promise.all([
        genderService.getAllGenders(),
        nationalityService.getAllNationalities()
      ]);
      setGenders(genderResponse?.data || []);
      setNationalities(nationalityResponse?.data || []);
    } catch (error) {
      console.error("Student Person Master Error:", error);
      setGenders([]);
      setNationalities([]);
    }
  };

  const fetchApplication = async () => {
    try {
      const response = await api.get("/student/application");
      const masterData = response?.data;
      if (!masterData) return;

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

      setIsSubmitted(SUBMITTED_STAGES.has(normalizedStage));
      setApplication(masterData);

      if (normalizedStage === "RECHECK_REQUIRED") {
        setCurrentStep(8);
      } else {
        let backendStep = Number(masterData?.currentStep ?? 1);
        if (!Number.isFinite(backendStep)) backendStep = 1;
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

      const rawVisa = masterData?.visaType || masterData?.visa || "";
      const mappedVisa = mapVisaNameToValue(rawVisa, visaOptions) || rawVisa;

      const visas = Array.isArray(masterData?.visas) && masterData.visas.length > 0
        ? masterData.visas.map((visa) => ({
            visaId: visa?.visaId || null,
            visaType: mapVisaNameToValue(visa?.visaType || visa?.visa || "", visaOptions) || visa?.visaType || "",
            eadType: visa?.eadType || "",
            otherEadType: visa?.otherEadType || "",
            visaExpiryDate: visa?.visaExpiryDate ? String(visa.visaExpiryDate).split("T")[0] : ""
          }))
        : [{
            visaId: null,
            visaType: mappedVisa,
            eadType: masterData?.eadType || "",
            otherEadType: masterData?.otherEadType || "",
            visaExpiryDate: masterData?.visaExpiryDate ? String(masterData.visaExpiryDate).split("T")[0] : ""
          }];

      const documents = Array.isArray(masterData?.documents)
        ? masterData.documents.map((doc) => ({
            personDocumentId: doc?.personDocumentId || null,
            documentType: doc?.documentType || "",
            documentNumber: doc?.documentNumber || "",
            fileName: doc?.fileName || "",
            file: null
          }))
        : [];

      const emergencyContacts = Array.isArray(masterData?.emergencyContacts) && masterData.emergencyContacts.length > 0
        ? masterData.emergencyContacts.map((contact) => ({
            emergencyContactId: contact?.emergencyContactId || null,
            contactName: contact?.contactName || "",
            relationship: contact?.relationship || "",
            phoneNumber: contact?.phoneNumber || "",
            addressLine1: contact?.addressLine1 || "",
            addressLine2: contact?.addressLine2 || "",
            country: contact?.country || "",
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
        nationalityId: masterData?.nationalityId || masterData?.nationality?.nationalityId || "",
        birthYear,
        isMarried: masterData?.isMarried === true || masterData?.isMarried === "true" || masterData?.isMarried === 1,
        contacts,
        addresses,
        sameAsPermanent,
        educations,
        workExperiences,
        visas,
        documents,
        emergencyContacts
      });

      setResume(masterData?.resume || masterData?.resumePath || null);
      setIdProof(masterData?.idProof || masterData?.idProofPath || null);
      setTranscript(masterData?.transcript || masterData?.transcriptPath || null);
      setIsDirty(false);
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
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));

    let updatedValue = value;
    if (name === "firstName" || name === "middleName" || name === "lastName") {
      updatedValue = capitalizeFirstLetter(value);
    }

    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : updatedValue }));
  };

  const handleArrayChange = (arrayName, index, field, value) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updated = [...(prev?.[arrayName] || [])];
      updated[index] = { ...(updated[index] || {}), [field]: value };
      return { ...prev, [arrayName]: updated };
    });
  };

  const handleContactChange = (index, field, value) => {
    setIsDirty(true);
    if (field === "contactValue" && (index === 1 || index === 3)) {
      value = String(value || "").replace(/\D/g, "").slice(0, 10);
    }
    handleArrayChange("contacts", index, field, value);
  };

  const handleAddressChange = (index, field, value) => {
    setIsDirty(true);
    setFormData((prev) => {
      const addresses = [...(prev?.addresses || [])];
      const updatedAddress = { ...(addresses[index] || {}) };

      if (field === "zipcode") {
        updatedAddress.zipcode = String(value || "").replace(/\D/g, "").slice(0, 10);
      } else {
        updatedAddress[field] = value;
      }

      addresses[index] = updatedAddress;

      if (index === 0 && prev.sameAsPermanent === true) {
        const current = addresses[1] || {};
        addresses[1] = {
          ...updatedAddress,
          addressId: current.addressId ?? null,
          addressTypeId: current.addressTypeId ?? null,
          addressTypeName: "CURRENT"
        };
      }

      return { ...prev, addresses };
    });
  };

  const handleSameAsPermanent = (e) => {
    const checked = Boolean(e?.target?.checked);
    setIsDirty(true);
    setFormData((prev) => {
      const addresses = [...(prev?.addresses || [])];
      const permanent = addresses[0] || {};
      const current = addresses[1] || {};

      if (checked) {
        addresses[1] = {
          ...permanent,
          addressId: current.addressId ?? null,
          addressTypeId: current.addressTypeId ?? null,
          addressTypeName: "CURRENT"
        };
      } else {
        addresses[1] = {
          addressId: current.addressId ?? null,
          addressTypeId: current.addressTypeId ?? null,
          addressTypeName: "CURRENT",
          houseNumber: "",
          addressLine1: "",
          addressLine2: "",
          country: "",
          state: "",
          city: "",
          zipcode: "",
          formattedAddress: ""
        };
      }

      return { ...prev, sameAsPermanent: checked, addresses };
    });
  };

  const handleEducationChange = (index, field, value) => {
    setIsDirty(true);
    setFormData((prev) => {
      const educations = [...(prev?.educations || [])];
      let updatedValue = value;
      if (field === "instituteName" || field === "fieldOfStudy") updatedValue = capitalizeFirstLetter(value);
      educations[index] = { ...(educations[index] || {}), [field]: updatedValue };
      return { ...prev, educations };
    });

    const errorKey = `edu_${index}_${field}`;
    if (errors[errorKey]) setErrors((prev) => ({ ...prev, [errorKey]: null }));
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
    setFormData((prev) => {
      const experiences = [...(prev?.workExperiences || [])];
      let updatedValue = value;
      if (field === "companyName" || field === "designation") updatedValue = capitalizeFirstLetter(value);
      experiences[index] = { ...(experiences[index] || {}), [field]: updatedValue };
      if (field === "currentlyWorking" && (value === true || value === "true")) experiences[index].endDate = "";
      return { ...prev, workExperiences: experiences };
    });

    const errorKey = `exp_${index}_${field}`;
    if (errors[errorKey]) setErrors((prev) => ({ ...prev, [errorKey]: null }));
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
      visas[index] = { ...(visas[index] || {}), [field]: value };

      if (field === "visaType") {
        const isEAD = value === "EAD";
        const noExpiry = value === "US_CITIZEN" || value === "US Citizen" || value === "GREEN_CARD" || value === "Green Card";
        if (!isEAD) {
          visas[index].eadType = "";
          visas[index].otherEadType = "";
        }
        if (noExpiry) visas[index].visaExpiryDate = "";
      }

      if (field === "eadType" && value !== "Other") visas[index].otherEadType = "";

      return { ...prev, visas };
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
    handleArrayChange("documents", index, field, value);
  };

  const addDocument = () => {
    setIsDirty(true);
    setFormData((prev) => ({
      ...prev,
      documents: [...(prev?.documents || []), { personDocumentId: null, documentType: "", documentNumber: "", fileName: "", file: null }]
    }));
  };

  const removeDocument = (index) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updated = [...(prev?.documents || [])];
      updated.splice(index, 1);
      return { ...prev, documents: updated };
    });
  };

  const handleDocumentFileChange = (index, e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;

    const maxFileSize = 5 * 1024 * 1024;
    if (file.size > maxFileSize) {
      showToast("File size must be less than 5 MB.", "error");
      e.target.value = "";
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];

    if (!allowedTypes.includes(file.type)) {
      showToast("Only PDF, JPG, JPEG, PNG, DOC and DOCX files are allowed.", "error");
      e.target.value = "";
      return;
    }

    setIsDirty(true);
    const documentType = formData?.documents?.[index]?.documentType;

    setFormData((prev) => {
      const documents = [...(prev?.documents || [])];
      documents[index] = { ...(documents[index] || {}), fileName: file.name, file };
      return { ...prev, documents };
    });

    if (documentType === "RESUME") setResume(file);
    else if (documentType === "ID_PROOF") setIdProof(file);
    else if (documentType === "TRANSCRIPT") setTranscript(file);
  };

  const handleEmergencyContactChange = (index, field, value) => {
    setIsDirty(true);
    if (field === "phoneNumber" || field === "zipcode") {
      value = String(value || "").replace(/\D/g, "").slice(0, 10);
    }
    handleArrayChange("emergencyContacts", index, field, value);
  };

  const validate = (step = currentStep) => {
    const validationErrors = {};
    const primaryEmail = formData?.contacts?.[0]?.contactValue || "";
    const primaryPhone = formData?.contacts?.[1]?.contactValue || "";
    const permanent = formData?.addresses?.[0] || {};
    const primaryVisa = formData?.visas?.[0] || {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = String(primaryPhone).replace(/\D/g, "");

    if (step === 1) {
      if (!formData?.firstName?.trim()) validationErrors.firstName = "First Name is required";
      if (!formData?.lastName?.trim()) validationErrors.lastName = "Last Name is required";
      if (!formData?.genderId) validationErrors.genderId = "Gender is required";
      if (!formData?.nationalityId) validationErrors.nationalityId = "Nationality is required";
    }

    if (step === 2) {
      if (!emailPattern.test(primaryEmail)) validationErrors.email = "Valid Email required";
      if (phoneDigits.length !== 10) validationErrors.phone = "Phone must contain 10 digits";
    }

    if (step === 3) {
      const permanent = formData?.addresses?.[0] || {};
      if (!permanent?.addressLine1?.trim()) validationErrors.addressLine1 = "Street Address Line 1 is required";
      if (!permanent?.country?.trim()) validationErrors.country = "Country is required";
      if (!permanent?.state?.trim()) validationErrors.state = "State is required";
      if (!permanent?.city?.trim()) validationErrors.city = "City is required";

      const permZip = String(permanent?.zipcode || "").replace(/\D/g, "");
      if (!permZip || permZip.length < 5) validationErrors.zipcode = "Zip Code must contain at least 5 digits";

      if (formData?.sameAsPermanent !== true) {
        const current = formData?.addresses?.[1] || {};
        if (!current?.addressLine1?.trim()) validationErrors.currentAddressLine1 = "Current Address Line 1 is required";
        if (!current?.country?.trim()) validationErrors.currentCountry = "Current Country is required";
        if (!current?.state?.trim()) validationErrors.currentState = "Current State is required";
        if (!current?.city?.trim()) validationErrors.currentCity = "Current City is required";

        const currentZip = String(current?.zipcode || "").replace(/\D/g, "");
        if (!currentZip || currentZip.length < 5) validationErrors.currentZipcode = "Current Zip Code must contain at least 5 digits";
      }
    }

    if (step === 4) {
      (formData?.educations || []).forEach((edu, index) => {
        if (!edu?.qualification?.trim()) validationErrors[`edu_${index}_qualification`] = "Qualification required";
        if (!edu?.instituteName?.trim()) validationErrors[`edu_${index}_instituteName`] = "Institute required";
        if (!edu?.fieldOfStudy?.trim()) validationErrors[`edu_${index}_fieldOfStudy`] = "Field required";
        if (!edu?.passingYear) validationErrors[`edu_${index}_passingYear`] = "Passing Year required";
      });
    }

    if (step === 6) {
      if (!primaryVisa?.visaType) validationErrors.visaType = "Visa Type is required";
      if (primaryVisa?.visaType === "EAD") {
        if (!primaryVisa?.eadType) validationErrors.eadType = "Type of EAD is required";
        if (primaryVisa?.eadType === "Other" && !primaryVisa?.otherEadType?.trim()) validationErrors.otherEadType = "Please specify EAD Type";
        if (!primaryVisa?.visaExpiryDate) validationErrors.visaExpiryDate = "Visa Expiry is required";
      }
    }

    if (step === 7) {
      const hasAnyDocument =
        (formData?.documents || []).some((doc) => doc?.fileName || doc?.personDocumentId || doc?.file) || resume || idProof || transcript;
      if (!hasAnyDocument) validationErrors.documents = "At least one document is required";
    }

    if (step === 8) {
      (formData?.emergencyContacts || []).forEach((contact, index) => {
        const hasAnyData =
          contact?.contactName?.trim() || contact?.relationship?.trim() || contact?.phoneNumber?.trim() || contact?.email?.trim();
        if (!hasAnyData) return;

        if (!contact?.contactName?.trim()) validationErrors[`emergency_${index}_contactName`] = "Name required";
        if (!contact?.relationship?.trim()) validationErrors[`emergency_${index}_relationship`] = "Relationship required";

        const phone = String(contact?.phoneNumber || "").replace(/\D/g, "");
        if (phone.length !== 10) validationErrors[`emergency_${index}_phoneNumber`] = "Phone must contain 10 digits";
      });
    }

    return validationErrors;
  };

  const buildApplicationFormData = (stepForBackend) => {
    const data = new FormData();
    data.append("sameAsPermanent", String(Boolean(formData?.sameAsPermanent)));

    const permanent = formData?.addresses?.[0] || {};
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
      isMarried: formData?.isMarried,
      email: primaryEmail,
      phone: primaryPhone,
      alternateEmail,
      alternatePhone,
      houseNumber: permanent?.houseNumber,
      addressLine: permanent?.addressLine1,
      addressLine2: permanent?.addressLine2,
      country: permanent?.country,
      state: permanent?.state,
      city: permanent?.city,
      zipCode: permanent?.zipcode,
      visaType: visa?.visaType,
      eadType: visa?.eadType,
      otherEadType: visa?.otherEadType,
      visaExpiryDate: visa?.visaExpiryDate
    };

    Object.entries(legacyFields).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") return;
      if (key === "phone" || key === "alternatePhone") {
        data.append(key, String(value).replace(/\D/g, ""));
      } else {
        data.append(key, String(value));
      }
    });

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
        country: address?.country,
        state: address?.state,
        city: address?.city,
        zipCode: address?.zipcode,
        formattedAddress: address?.formattedAddress
      };
      Object.entries(addressPayload).forEach(([field, value]) => {
        if (value !== null && value !== undefined && value !== "") data.append(`addresses[${index}].${field}`, String(value));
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

    (formData?.visas || []).forEach((visaItem, index) => {
      Object.entries(visaItem || {}).forEach(([field, value]) => {
        if (value === null || value === undefined || value === "") return;
        data.append(`visas[${index}].${field}`, String(value));
      });
    });

    (formData?.documents || []).forEach((document, index) => {
      if (!document) return;
      Object.entries(document).forEach(([field, value]) => {
        if (field === "file" || value === null || value === undefined || value === "") return;
        data.append(`documents[${index}].${field}`, String(value));
      });
      if (document?.file instanceof File) data.append("documentFiles", document.file);
    });

    if (resume instanceof File) data.append("resume", resume);
    if (idProof instanceof File) data.append("idProof", idProof);
    if (transcript instanceof File) data.append("transcript", transcript);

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
      if (!isDirty) {
        setCurrentStep(next);
        return;
      }

      const data = buildApplicationFormData(currentStep);
      await api.put("/student/application/update", data);
      setCurrentStep(next);
      setIsDirty(false);
    } catch (error) {
      console.error("Draft Save Error:", error);
      console.error("SERVER RESPONSE:", error?.response?.data);
      showToast(error?.response?.data?.message || "Unable to save draft. Please try again.", "error", "Draft Save Failed");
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
      const data = buildApplicationFormData(8);
      await api.put("/student/application/update", data);
      await api.put("/student/final-submit");

      showToast("Application Submitted Successfully!", "success", "Application Submitted");
      setIsDirty(false);
      setIsSubmitted(true);
      await fetchApplication();
    } catch (error) {
      console.error("Submission Error:", error);
      console.error("SERVER RESPONSE:", error?.response?.data);
      showToast(error?.response?.data?.message || "Unable to submit application. Please try again.", "error", "Submission Failed");
    }
  };

  if (!student) return <h2>Loading...</h2>;

  return (
    <StudentLayout student={student}>
      <div className="student-form-container">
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
              isUpdate={false}
              showNavigation={false}
              errors={errors}
            />
          )}

          {currentStep === 9 && <StudentReviewSection formData={formData} genders={genders} nationalities={nationalities} />}

          {!isSubmitted && (
            <div className="wizard-buttons" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", marginTop: "30px", gap: "15px" }}>
              <button type="button" disabled={currentStep === 1} onClick={previousStep}>← Previous</button>
              {currentStep < steps.length && <button type="button" onClick={nextStep}>Next →</button>}
              {currentStep === steps.length && <button type="submit">Submit Application</button>}
            </div>
          )}
        </form>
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
      contactValue: formatPhoneNumber(masterData?.phone || ""),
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
      contactValue: formatPhoneNumber(masterData?.alternatePhone || ""),
      isPrimary: false
    }
  ];
}

function buildAddressesFromApplication(masterData) {
  const permanentZip = masterData?.zipcode || masterData?.zipCode || "";
  const currentZip = masterData?.currentZipcode || masterData?.currentZipCode || "";

  const permanent = {
    addressId: masterData?.permanentAddressId || null,
    addressTypeId: masterData?.permanentAddressTypeId || null,
    addressTypeName: "PERMANENT",
    houseNumber: masterData?.houseNumber || "",
    addressLine1: masterData?.addressLine1 || masterData?.addressLine || "",
    addressLine2: masterData?.addressLine2 || "",
    country: masterData?.country || "",
    state: masterData?.state || "",
    city: masterData?.city || "",
    zipcode: permanentZip,
    formattedAddress: masterData?.formattedAddress || ""
  };

  const current = {
    addressId: masterData?.currentAddressId || null,
    addressTypeId: masterData?.currentAddressTypeId || null,
    addressTypeName: "CURRENT",
    houseNumber: masterData?.currentHouseNumber || "",
    addressLine1: masterData?.currentAddressLine1 || "",
    addressLine2: masterData?.currentAddressLine2 || "",
    country: masterData?.currentCountry || "",
    state: masterData?.currentState || "",
    city: masterData?.currentCity || "",
    zipcode: currentZip,
    formattedAddress: masterData?.currentFormattedAddress || ""
  };

  return [permanent, current];
}