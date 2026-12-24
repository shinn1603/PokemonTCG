package com.pokevault.modules.content;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class BlogController {

    private final BlogService blogService;

    public BlogController(BlogService blogService) {
        this.blogService = blogService;
    }

    @GetMapping("/api/v1/blog/categories")
    public ApiResponse<List<BlogService.CategoryDto>> categories() {
        return ApiResponse.ok(blogService.listCategories());
    }

    @GetMapping("/api/v1/blog/posts")
    public ApiResponse<List<BlogService.PostSummaryDto>> listPosts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String q) {
        return ApiResponse.ok(blogService.listPublishedPosts(category, tag, q));
    }

    @GetMapping("/api/v1/blog/posts/{slug}")
    public ApiResponse<BlogService.PostDetailDto> detail(@PathVariable String slug) {
        return ApiResponse.ok(blogService.getPostDetail(slug));
    }

    @PostMapping("/api/v1/blog/posts/{slug}/comments")
    public ApiResponse<BlogService.CommentDto> addComment(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable String slug,
            @Valid @RequestBody BlogService.CreateCommentRequest req) {
        BlogService.CommentDto dto = blogService.addComment(user.getId(), slug, req);
        String msg = "PENDING".equals(dto.status())
                ? "Bình luận đã được gửi và đang chờ kiểm duyệt"
                : "Đăng bình luận thành công";
        return ApiResponse.ok(msg, dto);
    }

    @GetMapping("/api/v1/admin/blog/posts")
    public ApiResponse<List<BlogService.AdminPostDto>> adminListPosts() {
        return ApiResponse.ok(blogService.listAllPostsForAdmin());
    }

    @PostMapping("/api/v1/admin/blog/posts")
    public ApiResponse<BlogService.PostSummaryDto> adminCreatePost(
            @AuthenticationPrincipal CustomUserDetails staff,
            @Valid @RequestBody BlogService.CreatePostRequest req) {
        return ApiResponse.ok("Đăng bài viết thành công", blogService.createPost(staff.getId(), req));
    }

    @PutMapping("/api/v1/admin/blog/posts/{id}")
    public ApiResponse<BlogService.AdminPostDto> adminUpdatePost(
            @PathVariable Long id,
            @Valid @RequestBody BlogService.CreatePostRequest req) {
        return ApiResponse.ok("Đã cập nhật bài viết", blogService.updatePost(id, req));
    }

    @DeleteMapping("/api/v1/admin/blog/posts/{id}")
    public ApiResponse<Void> adminDeletePost(@PathVariable Long id) {
        blogService.deletePost(id);
        return ApiResponse.ok("Đã xóa bài viết", null);
    }

    @GetMapping("/api/v1/admin/blog/comments")
    public ApiResponse<List<BlogService.CommentDto>> adminComments() {
        return ApiResponse.ok(blogService.listAllCommentsForAdmin());
    }

    @PatchMapping("/api/v1/admin/blog/comments/{id}")
    public ApiResponse<BlogService.CommentDto> adminModerateComment(
            @PathVariable Long id,
            @Valid @RequestBody BlogService.ModerateCommentRequest req) {
        return ApiResponse.ok("Đã cập nhật kiểm duyệt bình luận", blogService.moderateComment(id, req));
    }

    @DeleteMapping("/api/v1/admin/blog/comments/{id}")
    public ApiResponse<Void> adminDeleteComment(@PathVariable Long id) {
        blogService.deleteComment(id);
        return ApiResponse.ok("Đã xóa bình luận", null);
    }
}
