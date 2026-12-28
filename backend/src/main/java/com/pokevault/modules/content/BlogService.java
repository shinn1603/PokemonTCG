package com.pokevault.modules.content;

import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.CatalogDtos;
import com.pokevault.modules.catalog.CatalogService;
import com.pokevault.modules.catalog.ProductRepository;
import com.pokevault.modules.order.OrderRepository;
import com.pokevault.modules.order.OrderStatus;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

interface BlogCategoryRepository extends JpaRepository<BlogCategory, Long> {
    Optional<BlogCategory> findBySlug(String slug);
}

interface BlogPostRepository extends JpaRepository<BlogPost, Long> {
    Optional<BlogPost> findBySlug(String slug);
    List<BlogPost> findByStatusOrderByPublishedAtDesc(String status);
}

interface BlogCommentRepository extends JpaRepository<BlogComment, Long> {
    List<BlogComment> findByBlogPostIdAndStatusOrderByCreatedAtDesc(Long postId, String status);
    List<BlogComment> findAllByOrderByCreatedAtDesc();
}

@Service
public class BlogService {

    private static final List<String> SENSITIVE_WORDS = List.of("http://", "https://", "shop khac", "lua dao", "spam");

    private final BlogCategoryRepository categoryRepository;
    private final BlogPostRepository postRepository;
    private final BlogCommentRepository commentRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final CatalogService catalogService;

    public BlogService(BlogCategoryRepository categoryRepository,
                       BlogPostRepository postRepository,
                       BlogCommentRepository commentRepository,
                       UserRepository userRepository,
                       ProductRepository productRepository,
                       OrderRepository orderRepository,
                       CatalogService catalogService) {
        this.categoryRepository = categoryRepository;
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.catalogService = catalogService;
    }

    public record CategoryDto(Long id, String slug, String name, String description) {}
    public record CommentDto(Long id, Long postId, String postTitle, String userName, String content, String status, String moderationNote, LocalDateTime createdAt) {}
    public record PostSummaryDto(Long id, String slug, String title, String excerpt, String featuredImageUrl,
                                 CategoryDto category, String authorName, List<String> tags, Long viewCount, LocalDateTime publishedAt) {}
    public record PostDetailDto(Long id, String slug, String title, String excerpt, String content,
                                String featuredImageUrl, String metaTitle, String metaDescription,
                                CategoryDto category, String authorName, List<String> tags,
                                Long viewCount, LocalDateTime publishedAt,
                                List<CatalogDtos.ProductSummaryResponse> relatedProducts,
                                List<CommentDto> comments) {}

    public record AdminPostDto(Long id, String slug, String title, String excerpt, String content,
                               String featuredImageUrl, CategoryDto category, String authorName,
                               String tagsCsv, String status, Long viewCount,
                               LocalDateTime publishedAt, LocalDateTime createdAt) {}

    public record CreatePostRequest(@NotBlank String title, String slug, String excerpt, @NotBlank String content,
                                    String featuredImageUrl, String metaTitle, String metaDescription,
                                    Long categoryId, String tagsCsv, String status, List<Long> relatedProductIds) {}
    public record CreateCommentRequest(@NotBlank String content) {}
    public record ModerateCommentRequest(@NotBlank String status, String note) {}

    @Transactional(readOnly = true)
    public List<CategoryDto> listCategories() {
        return categoryRepository.findAll().stream()
                .map(c -> new CategoryDto(c.getId(), c.getSlug(), c.getName(), c.getDescription()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PostSummaryDto> listPublishedPosts(String categorySlug, String tag, String q) {
        String kw = q != null ? q.trim().toLowerCase() : "";
        return postRepository.findByStatusOrderByPublishedAtDesc("PUBLISHED").stream()
                .filter(p -> categorySlug == null || categorySlug.isBlank() || (p.getCategory() != null && p.getCategory().getSlug().equalsIgnoreCase(categorySlug)))
                .filter(p -> tag == null || tag.isBlank() || (p.getTagsCsv() != null && p.getTagsCsv().toLowerCase().contains(tag.toLowerCase())))
                .filter(p -> kw.isEmpty()
                        || p.getTitle().toLowerCase().contains(kw)
                        || (p.getExcerpt() != null && p.getExcerpt().toLowerCase().contains(kw))
                        || (p.getTagsCsv() != null && p.getTagsCsv().toLowerCase().contains(kw))
                        || (p.getContent() != null && p.getContent().toLowerCase().contains(kw)))
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public PostDetailDto getPostDetail(String slug) {
        BlogPost post = postRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết: " + slug));
        post.setViewCount(post.getViewCount() + 1);
        postRepository.save(post);

        List<CatalogDtos.ProductSummaryResponse> related = post.getRelatedProducts().stream()
                .map(catalogService::toSummary).toList();
        List<CommentDto> comments = commentRepository.findByBlogPostIdAndStatusOrderByCreatedAtDesc(post.getId(), "APPROVED")
                .stream().map(this::toCommentDto).toList();

        return new PostDetailDto(
                post.getId(), post.getSlug(), post.getTitle(), post.getExcerpt(), post.getContent(),
                post.getFeaturedImageUrl(), post.getMetaTitle(), post.getMetaDescription(),
                post.getCategory() != null ? new CategoryDto(post.getCategory().getId(), post.getCategory().getSlug(), post.getCategory().getName(), post.getCategory().getDescription()) : null,
                post.getAuthor().getFullName(), parseTags(post.getTagsCsv()), post.getViewCount(), post.getPublishedAt(),
                related, comments
        );
    }

    @Transactional
    public CommentDto addComment(Long userId, String slug, CreateCommentRequest req) {
        BlogPost post = postRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        String lower = req.content().toLowerCase();
        boolean flagged = SENSITIVE_WORDS.stream().anyMatch(lower::contains);
        boolean trustedCustomer = orderRepository.existsByUserIdAndStatusIn(userId, List.of(OrderStatus.DELIVERED, OrderStatus.COMPLETED));

        BlogComment comment = new BlogComment();
        comment.setBlogPost(post);
        comment.setUser(user);
        comment.setContent(req.content().trim());
        if (flagged || !trustedCustomer) {
            comment.setStatus("PENDING");
            comment.setModerationNote(flagged ? "Tự động chuyển duyệt do chứa link/từ khóa nhạy cảm" : "Tài khoản mới - chờ kiểm duyệt (Pre-moderation)");
        } else {
            comment.setStatus("APPROVED");
        }
        return toCommentDto(commentRepository.save(comment));
    }

    @Transactional
    public PostSummaryDto createPost(Long authorId, CreatePostRequest req) {
        User author = userRepository.findById(authorId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tác giả"));
        BlogPost post = new BlogPost();
        String slug = (req.slug() != null && !req.slug().isBlank()) ? req.slug().trim().toLowerCase() : "blog-" + System.currentTimeMillis();
        post.setSlug(slug);
        post.setTitle(req.title().trim());
        post.setExcerpt(req.excerpt());
        post.setContent(req.content());
        post.setFeaturedImageUrl(req.featuredImageUrl());
        post.setMetaTitle(req.metaTitle() != null ? req.metaTitle() : req.title());
        post.setMetaDescription(req.metaDescription() != null ? req.metaDescription() : req.excerpt());
        if (req.categoryId() != null) {
            categoryRepository.findById(req.categoryId()).ifPresent(post::setCategory);
        }
        post.setAuthor(author);
        post.setTagsCsv(req.tagsCsv());
        post.setStatus(req.status() != null ? req.status().toUpperCase() : "PUBLISHED");
        if ("PUBLISHED".equals(post.getStatus())) {
            post.setPublishedAt(LocalDateTime.now());
        }
        if (req.relatedProductIds() != null && !req.relatedProductIds().isEmpty()) {
            post.setRelatedProducts(productRepository.findAllById(req.relatedProductIds()));
        }
        return toSummary(postRepository.save(post));
    }

    @Transactional(readOnly = true)
    public List<AdminPostDto> listAllPostsForAdmin() {
        return postRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "id"))
                .stream().map(this::toAdminPostDto).toList();
    }

    @Transactional
    public AdminPostDto updatePost(Long postId, CreatePostRequest req) {
        BlogPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết #" + postId));
        if (req.slug() != null && !req.slug().isBlank()) {
            post.setSlug(req.slug().trim().toLowerCase());
        }
        post.setTitle(req.title().trim());
        post.setExcerpt(req.excerpt());
        post.setContent(req.content());
        post.setFeaturedImageUrl(req.featuredImageUrl());
        post.setMetaTitle(req.metaTitle() != null ? req.metaTitle() : req.title());
        post.setMetaDescription(req.metaDescription() != null ? req.metaDescription() : req.excerpt());
        if (req.categoryId() != null) {
            categoryRepository.findById(req.categoryId()).ifPresent(post::setCategory);
        } else {
            post.setCategory(null);
        }
        post.setTagsCsv(req.tagsCsv());
        String nextStatus = req.status() != null ? req.status().toUpperCase() : post.getStatus();
        post.setStatus(nextStatus);
        if ("PUBLISHED".equals(nextStatus) && post.getPublishedAt() == null) {
            post.setPublishedAt(LocalDateTime.now());
        }
        if (req.relatedProductIds() != null) {
            post.setRelatedProducts(productRepository.findAllById(req.relatedProductIds()));
        }
        return toAdminPostDto(postRepository.save(post));
    }

    @Transactional
    public void deletePost(Long postId) {
        if (!postRepository.existsById(postId)) {
            throw new ResourceNotFoundException("Không tìm thấy bài viết #" + postId);
        }
        postRepository.deleteById(postId);
    }

    @Transactional
    public void deleteComment(Long commentId) {
        if (!commentRepository.existsById(commentId)) {
            throw new ResourceNotFoundException("Không tìm thấy bình luận #" + commentId);
        }
        commentRepository.deleteById(commentId);
    }

    private AdminPostDto toAdminPostDto(BlogPost p) {
        CategoryDto cat = p.getCategory() != null
                ? new CategoryDto(p.getCategory().getId(), p.getCategory().getSlug(), p.getCategory().getName(), p.getCategory().getDescription())
                : null;
        return new AdminPostDto(p.getId(), p.getSlug(), p.getTitle(), p.getExcerpt(), p.getContent(),
                p.getFeaturedImageUrl(), cat, p.getAuthor().getFullName(), p.getTagsCsv(),
                p.getStatus(), p.getViewCount(), p.getPublishedAt(), p.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<CommentDto> listAllCommentsForAdmin() {
        return commentRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toCommentDto).toList();
    }

    @Transactional
    public CommentDto moderateComment(Long commentId, ModerateCommentRequest req) {
        BlogComment c = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bình luận"));
        c.setStatus(req.status().trim().toUpperCase());
        c.setModerationNote(req.note());
        return toCommentDto(commentRepository.save(c));
    }

    private PostSummaryDto toSummary(BlogPost p) {
        CategoryDto cat = p.getCategory() != null
                ? new CategoryDto(p.getCategory().getId(), p.getCategory().getSlug(), p.getCategory().getName(), p.getCategory().getDescription())
                : null;
        return new PostSummaryDto(p.getId(), p.getSlug(), p.getTitle(), p.getExcerpt(), p.getFeaturedImageUrl(),
                cat, p.getAuthor().getFullName(), parseTags(p.getTagsCsv()), p.getViewCount(), p.getPublishedAt());
    }

    private CommentDto toCommentDto(BlogComment c) {
        return new CommentDto(c.getId(), c.getBlogPost().getId(), c.getBlogPost().getTitle(),
                c.getUser().getFullName(), c.getContent(), c.getStatus(), c.getModerationNote(), c.getCreatedAt());
    }

    private List<String> parseTags(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isBlank()).toList();
    }
}
