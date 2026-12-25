package com.pokevault.modules.auth;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.config.AppProperties;
import com.pokevault.config.CustomUserDetails;
import com.pokevault.config.JwtService;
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

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserAddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppProperties appProperties;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       UserAddressRepository addressRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       AppProperties appProperties) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.addressRepository = addressRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email đã được đăng ký trong hệ thống");
        }
        User user = new User();
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone());
        user.setRole(RoleName.CUSTOMER);
        user.setPointBalance(0L);
        user.setActive(true);
        user = userRepository.save(user);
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
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseGet(() -> {
                    User u = new User();
                    u.setEmail(req.email().trim().toLowerCase());
                    u.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
                    u.setFullName(req.fullName().trim());
                    u.setAvatarUrl(req.avatarUrl());
                    u.setOauthProvider(req.provider().toUpperCase());
                    u.setOauthId(req.oauthId() != null ? req.oauthId() : UUID.randomUUID().toString());
                    u.setRole(RoleName.CUSTOMER);
                    u.setActive(true);
                    return userRepository.save(u);
                });
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Tài khoản đang bị khóa");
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
        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone());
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
