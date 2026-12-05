SUPER_ADMIN selected-dashboard role fix

Changed source files:
- lms_erp/security/JwtAuthenticationFilter.java
- lms_erp/auth/service/AuthService.java
- lms_erp/security/CurrentUserService.java

Behavior:
- Normal SUPER_ADMIN login token retains ROLE_SUPER_ADMIN.
- A token created by /auth/select-role uses its signed activeRole claim as the only request authority for that session.
- /auth/me resolves SUPER_ADMIN for a normal SUPER_ADMIN token and the selected dashboard role for a selected-role token.
- CurrentUserService role checks do not fall back to other persisted roles during a selected-role SUPER_ADMIN session.
- Selected roles are not persisted to the database.

Important packaging note:
The uploaded archive contained Java source files only. It did not contain pom.xml/build.gradle, application.properties, migrations, or other build/runtime resources, so a full Maven/Gradle compile and end-to-end startup test could not be run from this archive. This ZIP preserves the supplied source tree and applies the changes above.
