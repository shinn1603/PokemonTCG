package com.pokevault.modules.auth;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.config.AppProperties;
import com.pokevault.config.CustomUserDetails;
import com.pokevault.config.JwtService;
import com.pokevault.modules.notification.OtpService;
import com.pokevault.modules.order.EmailNotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {
    private static final String VN_PHONE_REGEX = "^(03|05|07|08|09)[0-9]{8}$";

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserAddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppProperties appProperties;
    private final OtpService otpService;
    private final EmailNotificationService emailService;
    private final GoogleAuthService googleAuthService;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       UserAddressRepository addressRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       AppProperties appProperties,
                       OtpService otpService,
                       EmailNotificationService emailService,
                       GoogleAuthService googleAuthService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.addressRepository = addressRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
        this.otpService = otpService;
        this.emailService = emailService;
        this.googleAuthService = googleAuthService;
    }

    public AuthDtos.AuthConfigResponse getAuthConfig() {
        return new AuthDtos.AuthConfigResponse(
                appProperties.getGoogle().getClientId(),
                appProperties.getGoogle().isConfigured(),
                appProperties.getBusiness().isMailEnabled(),
                appProperties.getBusiness().getOtpExpiryMinutes(),
                appProperties.getBusiness().getOtpResendCooldownSeconds()
        );
    }

    @Transactional
    public OtpService.OtpSendResult sendRegisterOtp(AuthDtos.SendOtpRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email đã được đăng ký trong hệ thống");
        }
        return otpService.issueOtp(email, "REGISTER", null, req.fullName(), true);
    }

    @Transactional
    public OtpService.OtpSendResult sendForgotPasswordOtp(AuthDtos.SendOtpRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản với email này"));
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa");
        }
        return otpService.issueOtp(email, "RESET_PASSWORD", null, user.getFullName(), true);
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
        otpService.verifyAndConsume(email, "RESET_PASSWORD", null, req.otpCode());
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setEmailVerified(true);
        userRepository.save(user);
        refreshTokenRepository.deleteByUserId(user.getId());
        emailService.sendPasswordResetSuccessEmail(user.getEmail(), user.getFullName());
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email đã được đăng ký trong hệ thống");
        }
        String phone = req.phone() != null ? req.phone().trim() : null;
        if (phone != null && !phone.isEmpty() && !phone.matches(VN_PHONE_REGEX)) {
            throw new BusinessException("Số điện thoại Việt Nam không hợp lệ (10 chữ số, đầu 03/05/07/08/09)");
        }
        otpService.verifyAndConsume(email, "REGISTER", null, req.otpCode());

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setPhone(phone != null && !phone.isEmpty() ? phone : null);
        user.setRole(RoleName.CUSTOMER);
        user.setPointBalance(0L);
        user.setActive(true);
        user.setEmailVerified(true);
        user = userRepository.save(user);
        emailService.sendWelcomeEmail(user.getEmail(), user.getFullName(), false);
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse googleLogin(AuthDtos.GoogleLoginRequest req) {
        GoogleAuthService.GoogleUserInfo info = googleAuthService.verifyIdToken(req.idToken());
        boolean[] isNew = {false};
        User user = userRepository.findByEmailIgnoreCase(info.email())
                .orElseGet(() -> {
                    isNew[0] = true;
                    User u = new User();
                    u.setEmail(info.email());
                    u.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
                    u.setFullName(info.fullName());
                    u.setAvatarUrl(info.avatarUrl());
                    u.setOauthProvider("GOOGLE");
                    u.setOauthId(info.sub());
                    u.setRole(RoleName.CUSTOMER);
                    u.setActive(true);
                    u.setEmailVerified(true);
                    return userRepository.save(u);
                });
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa");
        }
        boolean changed = false;
        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            user.setEmailVerified(true);
            changed = true;
        }
        if ((user.getAvatarUrl() == null || user.getAvatarUrl().isBlank()) && info.avatarUrl() != null) {
            user.setAvatarUrl(info.avatarUrl());
            changed = true;
        }
        if (user.getOauthProvider() == null) {
            user.setOauthProvider("GOOGLE");
            user.setOauthId(info.sub());
            changed = true;
        }
        if (changed) {
            user = userRepository.save(user);
        }
        if (isNew[0]) {
            emailService.sendWelcomeEmail(user.getEmail(), user.getFullName(), true);
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password())
        );
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, "Tài khoản không tồn tại"));
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa");
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse oauthLogin(AuthDtos.OAuthLoginRequest req) {
        if (appProperties.getGoogle().isConfigured()) {
            throw new BusinessException(HttpStatus.FORBIDDEN,
                    "Hệ thống đã bật Google OAuth 2.0 chính thức, vui lòng đăng nhập bằng nút Google");
        }
        String normalizedEmail = req.email().trim().toLowerCase();
        boolean[] isNew = {false};
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .map(existing -> {
                    if (existing.getRole() != RoleName.CUSTOMER) {
                        throw new BusinessException(HttpStatus.FORBIDDEN,
                                "Không thể đăng nhập tài khoản quản trị/nhân viên qua luồng OAuth mô phỏng");
                    }
                    if (!"GOOGLE".equalsIgnoreCase(existing.getOauthProvider())) {
                        throw new BusinessException(HttpStatus.CONFLICT,
                                "Email này đã đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng email và mật khẩu");
                    }
                    return existing;
                })
                .orElseGet(() -> {
                    isNew[0] = true;
                    User u = new User();
                    u.setEmail(normalizedEmail);
                    u.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
                    u.setFullName(req.fullName().trim());
                    u.setAvatarUrl(req.avatarUrl());
                    u.setOauthProvider(req.provider().toUpperCase());
                    u.setOauthId(req.oauthId() != null ? req.oauthId() : UUID.randomUUID().toString());
                    u.setRole(RoleName.CUSTOMER);
                    u.setActive(true);
                    u.setEmailVerified(true);
                    return userRepository.save(u);
                });
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa");
        }
        if (isNew[0]) {
            emailService.sendWelcomeEmail(user.getEmail(), user.getFullName(), true);
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(AuthDtos.RefreshRequest req) {
        RefreshToken rt = refreshTokenRepository.findByTokenAndRevokedFalse(req.refreshToken())
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, "Refresh token không hợp lệ"));
        if (rt.getExpiresAt().isBefore(LocalDateTime.now())) {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Refresh token đã hết hạn");
        }
        if (!Boolean.TRUE.equals(rt.getUser().getActive())) {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
            throw new BusinessException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa");
        }
        rt.setRevoked(true);
        refreshTokenRepository.save(rt);
        return issueTokens(rt.getUser());
    }

    @Transactional
    public void logout(Long userId) {
        refreshTokenRepository.deleteByUserId(userId);
    }

    public AuthDtos.UserProfileResponse getProfile(Long userId) {
        User user = getUserEntity(userId);
        return AuthDtos.UserProfileResponse.from(user);
    }

    @Transactional
    public AuthDtos.UserProfileResponse updateProfile(Long userId, AuthDtos.UpdateProfileRequest req) {
        User user = getUserEntity(userId);
        String phone = req.phone() != null ? req.phone().trim() : null;
        if (phone != null && !phone.isEmpty() && !phone.matches(VN_PHONE_REGEX)) {
            throw new BusinessException("Số điện thoại Việt Nam không hợp lệ (10 chữ số, đầu 03/05/07/08/09)");
        }
        user.setFullName(req.fullName().trim());
        user.setPhone(phone != null && !phone.isEmpty() ? phone : null);
        if (req.avatarUrl() != null) {
            user.setAvatarUrl(req.avatarUrl());
        }
        return AuthDtos.UserProfileResponse.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, AuthDtos.ChangePasswordRequest req) {
        User user = getUserEntity(userId);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("Mật khẩu hiện tại không đúng");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    public List<AuthDtos.AddressResponse> listAddresses(Long userId) {
        return addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId)
                .stream()
                .map(AuthDtos.AddressResponse::from)
                .toList();
    }

    @Transactional
    public AuthDtos.AddressResponse createAddress(Long userId, AuthDtos.AddressRequest req) {
        validateVnPhone(req.phone());
        User user = getUserEntity(userId);
        List<UserAddress> existing = addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId);
        boolean shouldBeDefault = Boolean.TRUE.equals(req.isDefault()) || existing.isEmpty();
        if (shouldBeDefault) {
            existing.forEach(a -> {
                if (Boolean.TRUE.equals(a.getIsDefault())) {
                    a.setIsDefault(false);
                    addressRepository.save(a);
                }
            });
        }
        UserAddress addr = new UserAddress();
        addr.setUser(user);
        addr.setReceiverName(req.receiverName().trim());
        addr.setPhone(req.phone().trim());
        addr.setProvince(req.province().trim());
        addr.setDistrict(req.district().trim());
        addr.setWard(req.ward().trim());
        addr.setStreetAddress(req.streetAddress().trim());
        addr.setIsDefault(shouldBeDefault);
        return AuthDtos.AddressResponse.from(addressRepository.save(addr));
    }

    @Transactional
    public AuthDtos.AddressResponse updateAddress(Long userId, Long addressId, AuthDtos.AddressRequest req) {
        validateVnPhone(req.phone());
        UserAddress addr = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ"));
        if (Boolean.TRUE.equals(req.isDefault())) {
            addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId).forEach(a -> {
                if (!a.getId().equals(addressId) && Boolean.TRUE.equals(a.getIsDefault())) {
                    a.setIsDefault(false);
                    addressRepository.save(a);
                }
            });
            addr.setIsDefault(true);
        }
        addr.setReceiverName(req.receiverName().trim());
        addr.setPhone(req.phone().trim());
        addr.setProvince(req.province().trim());
        addr.setDistrict(req.district().trim());
        addr.setWard(req.ward().trim());
        addr.setStreetAddress(req.streetAddress().trim());
        return AuthDtos.AddressResponse.from(addressRepository.save(addr));
    }

    @Transactional
    public void deleteAddress(Long userId, Long addressId) {
        UserAddress addr = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ"));
        boolean wasDefault = Boolean.TRUE.equals(addr.getIsDefault());
        addressRepository.delete(addr);
        addressRepository.flush();
        if (wasDefault) {
            List<UserAddress> remaining = addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId);
            if (!remaining.isEmpty()) {
                UserAddress nextDefault = remaining.get(0);
                nextDefault.setIsDefault(true);
                addressRepository.save(nextDefault);
            }
        }
    }

    private void validateVnPhone(String phone) {
        if (phone == null || !phone.trim().matches(VN_PHONE_REGEX)) {
            throw new BusinessException("Số điện thoại nhận hàng Việt Nam không hợp lệ (10 chữ số, đầu 03/05/07/08/09)");
        }
    }

    public User getUserEntity(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
    }

    private AuthDtos.AuthResponse issueTokens(User user) {
        CustomUserDetails details = new CustomUserDetails(user);
        String accessToken = jwtService.generateAccessToken(details);
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setToken(UUID.randomUUID() + "-" + UUID.randomUUID());
        rt.setExpiresAt(LocalDateTime.now().plusSeconds(appProperties.getJwt().getRefreshExpirationMs() / 1000));
        rt.setRevoked(false);
        refreshTokenRepository.save(rt);
        return new AuthDtos.AuthResponse(accessToken, rt.getToken(), AuthDtos.UserProfileResponse.from(user));
    }
}
