package com.lms_erp.employee.serviceImpl;

import com.lms_erp.employee.dto.DesignationRequest;
import com.lms_erp.employee.dto.DesignationResponse;
import com.lms_erp.employee.entity.Department;
import com.lms_erp.employee.entity.Designation;
import com.lms_erp.employee.entity.OrganizationalLevel;
import com.lms_erp.employee.exception.DesignationNotFoundException;
import com.lms_erp.employee.repository.DepartmentRepository;
import com.lms_erp.employee.repository.DesignationRepository;
import com.lms_erp.employee.repository.OrganizationalLevelRepository;
import com.lms_erp.employee.service.DesignationService;
import com.lms_erp.user.entity.Role;
import com.lms_erp.user.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class DesignationServiceImpl implements DesignationService {

    private final DesignationRepository designationRepository;
    private final RoleRepository roleRepository;
    private final DepartmentRepository departmentRepository;
    private final OrganizationalLevelRepository organizationalLevelRepository;

    @Override
    public DesignationResponse createDesignation(DesignationRequest request) {
        Department department = getDepartment(request.getDepartmentId());
        ensureDesignationNameAvailable(request.getDesignationName(), department.getDepartmentId(), null);

        Role role = getRole(request.getRoleId());
        OrganizationalLevel level = resolveLevel(request);

        Designation designation = Designation.builder()
                .designationName(request.getDesignationName().trim())
                .designationLevel(level.getLevelCode())
                .organizationalLevel(level)
                .role(role)
                .department(department)
                .build();

        return mapToResponse(designationRepository.save(designation));
    }

    @Override
    public DesignationResponse updateDesignation(Long designationId, DesignationRequest request) {
        Designation designation = designationRepository.findById(designationId)
                .orElseThrow(() -> new DesignationNotFoundException(
                        "Designation not found with id : " + designationId));

        Department department = getDepartment(request.getDepartmentId());
        ensureDesignationNameAvailable(request.getDesignationName(), department.getDepartmentId(), designationId);

        Role role = getRole(request.getRoleId());
        OrganizationalLevel level = resolveLevel(request);

        designation.setDesignationName(request.getDesignationName().trim());
        designation.setDesignationLevel(level.getLevelCode());
        designation.setOrganizationalLevel(level);
        designation.setRole(role);
        designation.setDepartment(department);

        return mapToResponse(designationRepository.save(designation));
    }

    @Override
    @Transactional(readOnly = true)
    public DesignationResponse getDesignationById(Long designationId) {
        Designation designation = designationRepository.findById(designationId)
                .orElseThrow(() -> new DesignationNotFoundException(
                        "Designation not found with id : " + designationId));
        return mapToResponse(designation);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DesignationResponse> getAllDesignations() {
        return designationRepository.findAll().stream().map(this::mapToResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DesignationResponse> getDesignationsByDepartment(Long departmentId) {
        return designationRepository.findByDepartment_DepartmentId(departmentId)
                .stream().map(this::mapToResponse).toList();
    }

    @Override
    public void deleteDesignation(Long designationId) {
        Designation designation = designationRepository.findById(designationId)
                .orElseThrow(() -> new DesignationNotFoundException(
                        "Designation not found with id : " + designationId));
        designationRepository.delete(designation);
    }

    private Department getDepartment(Long departmentId) {
        if (departmentId == null) {
            throw new IllegalArgumentException("Department is required.");
        }
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Department not found with id : " + departmentId));
    }

    private Role getRole(Long roleId) {
        if (roleId == null) {
            throw new IllegalArgumentException("System role is required.");
        }
        return roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException("Role not found with id : " + roleId));
    }

    private OrganizationalLevel resolveLevel(DesignationRequest request) {
        if (request.getOrganizationalLevelId() != null) {
            return organizationalLevelRepository.findById(request.getOrganizationalLevelId())
                    .filter(level -> Boolean.TRUE.equals(level.getActive()))
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Organizational level not found or inactive: " + request.getOrganizationalLevelId()));
        }

        // Backward compatibility for clients still sending designationLevel: "L1" ... "L5".
        String legacyCode = request.getDesignationLevel();
        if (legacyCode != null && !legacyCode.isBlank()) {
            return organizationalLevelRepository.findByLevelCodeIgnoreCase(legacyCode.trim())
                    .filter(level -> Boolean.TRUE.equals(level.getActive()))
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Invalid organizational level. Select one of L1, L2, L3, L4 or L5."));
        }

        throw new IllegalArgumentException("Organizational level is required.");
    }

    private void ensureDesignationNameAvailable(String name, Long departmentId, Long currentDesignationId) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Designation name is required.");
        }

        designationRepository.findByDesignationNameAndDepartment_DepartmentId(name.trim(), departmentId)
                .ifPresent(existing -> {
                    if (currentDesignationId == null
                            || !existing.getDesignationId().equals(currentDesignationId)) {
                        throw new IllegalArgumentException(
                                "This designation already exists in the selected department.");
                    }
                });
    }

    private DesignationResponse mapToResponse(Designation designation) {
        OrganizationalLevel level = designation.getOrganizationalLevel();
        return DesignationResponse.builder()
                .designationId(designation.getDesignationId())
                .designationName(designation.getDesignationName())
                .designationLevel(level != null ? level.getLevelCode() : designation.getDesignationLevel())
                .organizationalLevelId(level != null ? level.getOrganizationalLevelId() : null)
                .organizationalLevelCode(level != null ? level.getLevelCode() : designation.getDesignationLevel())
                .organizationalLevelName(level != null ? level.getLevelName() : null)
                .roleName(designation.getRole() != null ? designation.getRole().getRoleName() : null)
                .roleId(designation.getRole() != null ? designation.getRole().getRoleId() : null)
                .departmentId(designation.getDepartment() != null ? designation.getDepartment().getDepartmentId() : null)
                .departmentName(designation.getDepartment() != null ? designation.getDepartment().getDepartmentName() : null)
                .build();
    }
}
