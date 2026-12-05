package com.lms_erp;

import com.lms_erp.common.UtcDateTime;
import com.lms_erp.person.entity.ContactTypeMaster;
import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.entity.Department;
import com.lms_erp.employee.entity.Designation;
import com.lms_erp.employee.entity.EmployeeStatusMaster;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.employee.repository.DepartmentRepository;
import com.lms_erp.employee.repository.DesignationRepository;
import com.lms_erp.employee.repository.EmployeeStatusRepository;
import java.time.LocalDate;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.entity.PersonContact;
import com.lms_erp.person.repository.ContactTypeMasterRepository;
import com.lms_erp.person.repository.PersonContactRepository;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.user.entity.Role;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.entity.UserRole;
import com.lms_erp.user.repository.RoleRepository;
import com.lms_erp.user.repository.UserRepository;
import com.lms_erp.user.repository.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
public class SuperAdminInitializer implements CommandLineRunner {
    private final UserRepository userRepository;
    private final PersonRepository personRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final ContactTypeMasterRepository contactTypeRepository;
    private final PersonContactRepository personContactRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final EmployeeStatusRepository employeeStatusRepository;

    @Value("${superadmin.temp.username}")
    private String superAdminEmail;
    @Value("${superadmin.temp.password}")
    private String superAdminPassword;

    @Override
    @Transactional
    public void run(String... args) {
        if (superAdminPassword == null || superAdminPassword.isBlank()) {
            log.warn("SUPER_ADMIN not bootstrapped: configure SUPER_ADMIN_PASSWORD.");
            return;
        }
        Role role = roleRepository.findByRoleName("SUPER_ADMIN").orElseGet(() -> {
            Role newRole = new Role(); newRole.setRoleName("SUPER_ADMIN");
            return roleRepository.save(newRole);
        });
        User user = userRepository.findByUsername(superAdminEmail).orElse(null);
        if (user == null) {
            if (personContactRepository.existsByContactValue(superAdminEmail)) {
                throw new IllegalStateException("SUPER_ADMIN email is already assigned to a different person contact: " + superAdminEmail);
            }
            Person person = new Person();
            person.setFirstName("Super"); person.setLastName("Administrator");
            person = personRepository.save(person);
            ContactTypeMaster emailType = contactTypeRepository.findByContactTypeNameIgnoreCase("PRIMARY_EMAIL")
                    .orElseThrow(() -> new IllegalStateException("PRIMARY_EMAIL contact type is missing."));
            PersonContact contact = new PersonContact();
            contact.setPerson(person); contact.setContactType(emailType);
            contact.setContactValue(superAdminEmail); contact.setIsPrimary(true);
            personContactRepository.save(contact);
            user = new User(); user.setPerson(person); user.setUsername(superAdminEmail);
            user.setPassword(passwordEncoder.encode(superAdminPassword));
            user.setIsActive(true); user.setIsLocked(false); user.setFailedAttempts(0);
            user.setMustChangePassword(false); user.setPasswordChangedAt(UtcDateTime.now());
            user = userRepository.save(user);
            log.info("SUPER_ADMIN account created for {}. Password is not logged.", superAdminEmail);
        }
        if (!userRoleRepository.existsByUserAndRole(user, role)) {
            UserRole userRole = new UserRole(); userRole.setUser(user); userRole.setRole(role);
            userRoleRepository.save(userRole);
        }
        // Preserve the bootstrap data previously supplied by AdminInitializer,
        // so SUPER_ADMIN can use employee-dependent dashboard services.
        Person person = user.getPerson();
        if (person != null && employeeRepository.findByPersonPersonId(person.getPersonId()).isEmpty()) {
            Department department = departmentRepository.findByDepartmentName("Administration")
                    .orElseGet(() -> departmentRepository.save(Department.builder()
                            .departmentName("Administration")
                            .description("System administration department").build()));
            EmployeeStatusMaster status = employeeStatusRepository.findByStatusName("ACTIVE")
                    .orElseGet(() -> employeeStatusRepository.save(EmployeeStatusMaster.builder()
                            .statusName("ACTIVE").build()));
            Designation designation = designationRepository.findByDesignationName("System Administrator")
                    .orElseGet(() -> designationRepository.save(Designation.builder()
                            .designationName("System Administrator")
                            .designationLevel("ADMIN").role(role).build()));
            Employee employee = Employee.builder().person(person)
                    .employeeCode("SUPERADMIN-" + person.getPersonId())
                    .joiningDate(LocalDate.now()).department(department)
                    .designation(designation).employmentType("Permanent")
                    .employeeStatus(status).build();
            employeeRepository.save(employee);
            log.info("SUPER_ADMIN employee profile created for personId={}", person.getPersonId());
        }
    }
}
