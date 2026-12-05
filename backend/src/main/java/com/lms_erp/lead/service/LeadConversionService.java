package com.lms_erp.lead.service;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.exception.HttpException;
import com.lms_erp.lead.entity.Lead;
import com.lms_erp.lead.entity.LeadStatusHistory;
import com.lms_erp.lead.entity.LeadStatusMaster;
import com.lms_erp.lead.enums.LeadPriority;
import com.lms_erp.lead.repository.LeadRepository;
import com.lms_erp.lead.repository.LeadStatusHistoryRepository;
import com.lms_erp.lead.repository.LeadStatusMasterRepository;
import com.lms_erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Added by Shweta - 2026-11-19
@Service
@RequiredArgsConstructor
public class LeadConversionService {

    private final LeadRepository leadRepository;
    private final LeadStatusHistoryRepository leadStatusHistoryRepository;
    private final LeadStatusMasterRepository leadStatusMasterRepository;
    private final CurrentUserService currentUserService;

    @Transactional
    public Lead convertLead(Long leadId) {

        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lead not found")
                );

        LeadStatusMaster oldStatus = lead.getLeadStatus();
        LeadStatusMaster convertedStatus = getLeadStatus("CONVERTED");

        Employee currentEmployee = currentUserService.getCurrentEmployee();

        lead.setLeadPriority(LeadPriority.HOT);
        lead.setLeadStatus(convertedStatus);
        lead.setIsArchived(false);

        Lead savedLead = leadRepository.save(lead);

        saveStatusHistory(
                savedLead,
                oldStatus,
                convertedStatus,
                currentEmployee
        );

        return savedLead;
    }

    @Transactional
    public Lead insertLead(Long leadId) {

        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lead not found")
                );

        LeadStatusMaster oldStatus = lead.getLeadStatus();
        LeadStatusMaster insertedStatus = getLeadStatus("INSERTED");

        Employee currentEmployee = currentUserService.getCurrentEmployee();

        lead.setLeadPriority(LeadPriority.WARM);
        lead.setLeadStatus(insertedStatus);

        Lead savedLead = leadRepository.save(lead);

        saveStatusHistory(
                savedLead,
                oldStatus,
                insertedStatus,
                currentEmployee
        );

        return savedLead;
    }

    private void saveStatusHistory(
            Lead lead,
            LeadStatusMaster oldStatus,
            LeadStatusMaster newStatus,
            Employee changedBy
    ) {
        if (changedBy == null || changedBy.getPerson() == null) {
            throw new IllegalStateException(
                    "Authenticated employee/person is required for lead history"
            );
        }

        LeadStatusHistory history = new LeadStatusHistory();

        history.setLead(lead);
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setChangedByPerson(changedBy.getPerson());
        history.setRemarks("Status changed through lead conversion");

        leadStatusHistoryRepository.save(history);
    }

    private LeadStatusMaster getLeadStatus(String statusName) {

        return leadStatusMasterRepository
                .findByStatusName(statusName)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Lead Status not found: " + statusName
                        )
                );
    }
    // Added by Shweta - 2026-11-19
    @Transactional
    public Lead archiveLead(Long leadId) {

        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lead not found")
                );

        lead.setIsArchived(true);

        return leadRepository.save(lead);
    }
}