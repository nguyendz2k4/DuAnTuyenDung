-- TuyenDung ERD | drawDB MySQL import | 36 tables | structure only.
-- FK_ comes from EF Core. ERD_REF_ represents relationships used by the application.
-- notifications.related_id has different targets depending on notifications.type.

CREATE TABLE AspNetUsers (
    Id varchar(450) NOT NULL,
    UserName varchar(256),
    NormalizedUserName varchar(256),
    Email varchar(256),
    NormalizedEmail varchar(256),
    EmailConfirmed bit NOT NULL,
    PasswordHash longtext,
    SecurityStamp longtext,
    ConcurrencyStamp longtext,
    PhoneNumber longtext,
    PhoneNumberConfirmed bit NOT NULL,
    TwoFactorEnabled bit NOT NULL,
    LockoutEnd varchar(40),
    LockoutEnabled bit NOT NULL,
    AccessFailedCount int NOT NULL,
    CONSTRAINT PK_AspNetUsers PRIMARY KEY (Id)
);

CREATE TABLE AspNetRoles (
    Id varchar(450) NOT NULL,
    Name varchar(256),
    NormalizedName varchar(256),
    ConcurrencyStamp longtext,
    CONSTRAINT PK_AspNetRoles PRIMARY KEY (Id)
);

CREATE TABLE AspNetUserRoles (
    UserId varchar(450) NOT NULL,
    RoleId varchar(450) NOT NULL,
    CONSTRAINT PK_AspNetUserRoles PRIMARY KEY (UserId, RoleId),
    CONSTRAINT FK_AspNetUserRoles_AspNetRoles_RoleId FOREIGN KEY (RoleId) REFERENCES AspNetRoles (Id) ON DELETE CASCADE,
    CONSTRAINT FK_AspNetUserRoles_AspNetUsers_UserId FOREIGN KEY (UserId) REFERENCES AspNetUsers (Id) ON DELETE CASCADE
);

CREATE TABLE AspNetUserClaims (
    Id int NOT NULL AUTO_INCREMENT,
    UserId varchar(450) NOT NULL,
    ClaimType longtext,
    ClaimValue longtext,
    CONSTRAINT PK_AspNetUserClaims PRIMARY KEY (Id),
    CONSTRAINT FK_AspNetUserClaims_AspNetUsers_UserId FOREIGN KEY (UserId) REFERENCES AspNetUsers (Id) ON DELETE CASCADE
);

CREATE TABLE AspNetRoleClaims (
    Id int NOT NULL AUTO_INCREMENT,
    RoleId varchar(450) NOT NULL,
    ClaimType longtext,
    ClaimValue longtext,
    CONSTRAINT PK_AspNetRoleClaims PRIMARY KEY (Id),
    CONSTRAINT FK_AspNetRoleClaims_AspNetRoles_RoleId FOREIGN KEY (RoleId) REFERENCES AspNetRoles (Id) ON DELETE CASCADE
);

CREATE TABLE AspNetUserLogins (
    LoginProvider varchar(450) NOT NULL,
    ProviderKey varchar(450) NOT NULL,
    ProviderDisplayName longtext,
    UserId varchar(450) NOT NULL,
    CONSTRAINT PK_AspNetUserLogins PRIMARY KEY (LoginProvider, ProviderKey),
    CONSTRAINT FK_AspNetUserLogins_AspNetUsers_UserId FOREIGN KEY (UserId) REFERENCES AspNetUsers (Id) ON DELETE CASCADE
);

CREATE TABLE AspNetUserTokens (
    UserId varchar(450) NOT NULL,
    LoginProvider varchar(450) NOT NULL,
    Name varchar(450) NOT NULL,
    `Value` longtext,
    CONSTRAINT PK_AspNetUserTokens PRIMARY KEY (UserId, LoginProvider, Name),
    CONSTRAINT FK_AspNetUserTokens_AspNetUsers_UserId FOREIGN KEY (UserId) REFERENCES AspNetUsers (Id) ON DELETE CASCADE
);

CREATE TABLE users (
    user_id int NOT NULL AUTO_INCREMENT,
    full_name varchar(100),
    avatar varchar(500),
    google_id varchar(255),
    facebook_id varchar(255),
    is_verified smallint,
    status smallint,
    created_at datetime(6),
    updated_at datetime(6),
    last_login datetime,
    IdentityUserId varchar(450),
    CONSTRAINT PK_users_user_id PRIMARY KEY (user_id),
    CONSTRAINT ERD_REF_users_IdentityUserId FOREIGN KEY (IdentityUserId) REFERENCES AspNetUsers (Id)
);

CREATE TABLE user_profiles (
    profile_id int NOT NULL AUTO_INCREMENT,
    user_id int NOT NULL UNIQUE,
    full_name varchar(255),
    phone varchar(20),
    address longtext,
    bio longtext,
    created_at datetime NOT NULL,
    updated_at datetime NOT NULL,
    CONSTRAINT PK_user_profiles_profile_id PRIMARY KEY (profile_id),
    CONSTRAINT ERD_REF_user_profiles_user_id FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE industry (
    industry_id int NOT NULL AUTO_INCREMENT,
    name_industry varchar(255),
    CONSTRAINT PK_industry_industry_id PRIMARY KEY (industry_id)
);

CREATE TABLE employers (
    employer_id int NOT NULL AUTO_INCREMENT,
    user_id int NOT NULL UNIQUE,
    company_name varchar(100),
    company_website varchar(255),
    company_size varchar(50),
    industry_id int,
    phone varchar(15),
    address varchar(255),
    description longtext,
    logo varchar(255),
    approval_status varchar(20) NOT NULL,
    is_profile_completed bit NOT NULL,
    vision longtext,
    mission longtext,
    founded_year int,
    average_age varchar(50),
    main_industry varchar(255),
    business_sectors varchar(1000),
    map_embed_url varchar(1000),
    latitude double,
    longitude double,
    company_benefits longtext,
    company_images longtext,
    CONSTRAINT PK_employers_employer_id PRIMARY KEY (employer_id),
    CONSTRAINT FK_employers_industry_industry_id FOREIGN KEY (industry_id) REFERENCES industry (industry_id),
    CONSTRAINT ERD_REF_employers_user_id FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE job_categories (
    category_id int NOT NULL AUTO_INCREMENT,
    name varchar(100),
    description longtext,
    CONSTRAINT PK_job_categories_category_id PRIMARY KEY (category_id)
);

CREATE TABLE job_posts (
    job_id int NOT NULL AUTO_INCREMENT,
    employer_id int,
    category_id int,
    title varchar(255),
    description longtext,
    requirements longtext,
    salary_range varchar(255),
    job_type varchar(255),
    location varchar(1000),
    province varchar(100),
    experience varchar(100),
    tags varchar(1000),
    benefits longtext,
    extra_benefits longtext,
    required_knowledge longtext,
    required_skills longtext,
    preferred_skills longtext,
    working_time longtext,
    status varchar(50),
    created_at datetime,
    updated_at datetime,
    `level` varchar(100),
    education varchar(100),
    quantity int,
    work_form varchar(100),
    images longtext,
    view_count int,
    deadline datetime,
    is_approved smallint,
    CONSTRAINT PK_job_posts_job_id PRIMARY KEY (job_id),
    CONSTRAINT FK_job_posts_employers_employer_id FOREIGN KEY (employer_id) REFERENCES employers (employer_id),
    CONSTRAINT FK_job_posts_job_categories_category_id FOREIGN KEY (category_id) REFERENCES job_categories (category_id)
);

CREATE TABLE job_post_categories (
    job_id int NOT NULL,
    category_id int NOT NULL,
    CONSTRAINT PK_job_post_categories_job_id PRIMARY KEY (job_id, category_id),
    CONSTRAINT ERD_REF_job_post_categories_job_id FOREIGN KEY (job_id) REFERENCES job_posts (job_id),
    CONSTRAINT ERD_REF_job_post_categories_category_id FOREIGN KEY (category_id) REFERENCES job_categories (category_id)
);

CREATE TABLE job_post_features (
    job_post_feature_id int NOT NULL AUTO_INCREMENT,
    job_id int NOT NULL,
    feature_type varchar(9) NOT NULL,
    start_date datetime NOT NULL,
    end_date datetime NOT NULL,
    priority int,
    CONSTRAINT PK_job_post_features_job_post_feature_id PRIMARY KEY (job_post_feature_id),
    CONSTRAINT ERD_REF_job_post_features_job_id FOREIGN KEY (job_id) REFERENCES job_posts (job_id)
);

CREATE TABLE job_seekers (
    seeker_id int NOT NULL AUTO_INCREMENT,
    user_id int NOT NULL UNIQUE,
    full_name varchar(30),
    date_of_birth date,
    gender varchar(10),
    phone varchar(15),
    address varchar(255),
    skills longtext,
    education_level varchar(100),
    experience_years int,
    CONSTRAINT PK_job_seekers_seeker_id PRIMARY KEY (seeker_id),
    CONSTRAINT ERD_REF_job_seekers_user_id FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE resumes (
    resume_id int NOT NULL AUTO_INCREMENT,
    seeker_id int,
    title varchar(255),
    summary longtext,
    experience longtext,
    education longtext,
    skills longtext,
    created_at datetime,
    updated_at datetime,
    CONSTRAINT PK_resumes_resume_id PRIMARY KEY (resume_id),
    CONSTRAINT ERD_REF_resumes_seeker_id FOREIGN KEY (seeker_id) REFERENCES job_seekers (seeker_id)
);

CREATE TABLE cv_uploads (
    cv_id int NOT NULL AUTO_INCREMENT,
    seeker_id int,
    file_path varchar(255),
    file_type varchar(255),
    uploaded_at datetime,
    CONSTRAINT PK_cv_uploads_cv_id PRIMARY KEY (cv_id),
    CONSTRAINT ERD_REF_cv_uploads_seeker_id FOREIGN KEY (seeker_id) REFERENCES job_seekers (seeker_id)
);

CREATE TABLE applications (
    application_id int NOT NULL AUTO_INCREMENT,
    job_id int,
    seeker_id int,
    full_name varchar(100),
    email varchar(100),
    phone varchar(20),
    location varchar(255),
    resume_id int,
    cv_id int,
    cover_letter longtext,
    status varchar(255),
    applied_at datetime,
    CONSTRAINT PK_applications_application_id PRIMARY KEY (application_id),
    CONSTRAINT ERD_REF_applications_job_id FOREIGN KEY (job_id) REFERENCES job_posts (job_id),
    CONSTRAINT ERD_REF_applications_seeker_id FOREIGN KEY (seeker_id) REFERENCES job_seekers (seeker_id),
    CONSTRAINT ERD_REF_applications_resume_id FOREIGN KEY (resume_id) REFERENCES resumes (resume_id),
    CONSTRAINT ERD_REF_applications_cv_id FOREIGN KEY (cv_id) REFERENCES cv_uploads (cv_id)
);

CREATE TABLE saved_jobs (
    UserId int NOT NULL,
    JobId int NOT NULL,
    CreatedAt datetime(6) NOT NULL,
    CONSTRAINT PK_saved_jobs PRIMARY KEY (UserId, JobId),
    CONSTRAINT ERD_REF_saved_jobs_UserId FOREIGN KEY (UserId) REFERENCES users (user_id),
    CONSTRAINT ERD_REF_saved_jobs_JobId FOREIGN KEY (JobId) REFERENCES job_posts (job_id)
);

CREATE TABLE employer_reviews (
    review_id int NOT NULL AUTO_INCREMENT,
    seeker_id int,
    employer_id int,
    rating smallint,
    `comment` varchar(300),
    created_at datetime,
    CONSTRAINT PK_employer_reviews_review_id PRIMARY KEY (review_id),
    CONSTRAINT ERD_REF_employer_reviews_employer_id FOREIGN KEY (employer_id) REFERENCES employers (employer_id),
    CONSTRAINT ERD_REF_employer_reviews_seeker_id FOREIGN KEY (seeker_id) REFERENCES job_seekers (seeker_id)
);

CREATE TABLE seeker_feedback (
    feedback_id int NOT NULL AUTO_INCREMENT,
    employer_id int,
    seeker_id int,
    rating smallint,
    `comment` varchar(300),
    created_at datetime,
    CONSTRAINT PK_seeker_feedback_feedback_id PRIMARY KEY (feedback_id),
    CONSTRAINT ERD_REF_seeker_feedback_employer_id FOREIGN KEY (employer_id) REFERENCES employers (employer_id),
    CONSTRAINT ERD_REF_seeker_feedback_seeker_id FOREIGN KEY (seeker_id) REFERENCES job_seekers (seeker_id)
);

CREATE TABLE service_packages (
    package_id int NOT NULL AUTO_INCREMENT,
    name varchar(30),
    description longtext,
    price float,
    duration_days smallint,
    features longtext,
    CONSTRAINT PK_service_packages_package_id PRIMARY KEY (package_id)
);

CREATE TABLE employer_packages (
    employer_package_id int NOT NULL AUTO_INCREMENT,
    employer_id int NOT NULL,
    package_id int NOT NULL,
    start_date datetime NOT NULL,
    end_date datetime NOT NULL,
    status varchar(9),
    created_at datetime,
    CONSTRAINT PK_employer_packages_employer_package_id PRIMARY KEY (employer_package_id),
    CONSTRAINT ERD_REF_employer_packages_employer_id FOREIGN KEY (employer_id) REFERENCES employers (employer_id),
    CONSTRAINT ERD_REF_employer_packages_package_id FOREIGN KEY (package_id) REFERENCES service_packages (package_id)
);

CREATE TABLE transactions (
    transaction_id int NOT NULL AUTO_INCREMENT,
    user_id int,
    package_id int,
    amount decimal(10,2),
    status varchar(255),
    created_at datetime,
    CONSTRAINT PK_transactions_transaction_id PRIMARY KEY (transaction_id),
    CONSTRAINT FK_transactions_service_packages_package_id FOREIGN KEY (package_id) REFERENCES service_packages (package_id),
    CONSTRAINT ERD_REF_transactions_user_id FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE messages (
    message_id int NOT NULL AUTO_INCREMENT,
    sender_id int,
    receiver_id int,
    content longtext,
    is_read smallint,
    created_at datetime,
    CONSTRAINT PK_messages_message_id PRIMARY KEY (message_id),
    CONSTRAINT ERD_REF_messages_sender_id FOREIGN KEY (sender_id) REFERENCES users (user_id),
    CONSTRAINT ERD_REF_messages_receiver_id FOREIGN KEY (receiver_id) REFERENCES users (user_id)
);

CREATE TABLE notifications (
    notification_id int NOT NULL AUTO_INCREMENT,
    user_id int NOT NULL,
    `type` varchar(18) NOT NULL,
    title varchar(255) NOT NULL,
    content longtext NOT NULL,
    related_id int,
    is_read smallint,
    created_at datetime,
    CONSTRAINT PK_notifications_notification_id PRIMARY KEY (notification_id),
    CONSTRAINT ERD_REF_notifications_user_id FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE calendar_events (
    Id int NOT NULL AUTO_INCREMENT,
    UserId int NOT NULL,
    Title varchar(200) NOT NULL,
    `Start` datetime(6) NOT NULL,
    `End` datetime(6),
    `Level` varchar(20) NOT NULL,
    CONSTRAINT PK_calendar_events PRIMARY KEY (Id),
    CONSTRAINT ERD_REF_calendar_events_UserId FOREIGN KEY (UserId) REFERENCES users (user_id)
);

CREATE TABLE support_sessions (
    session_id int NOT NULL AUTO_INCREMENT,
    session_key varchar(100) NOT NULL UNIQUE,
    user_id int,
    user_name varchar(150),
    user_email varchar(150),
    user_role varchar(30),
    status varchar(30) NOT NULL,
    created_at datetime,
    updated_at datetime,
    CONSTRAINT PK_support_sessions_session_id PRIMARY KEY (session_id),
    CONSTRAINT ERD_REF_support_sessions_user_id FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE support_messages (
    message_id int NOT NULL AUTO_INCREMENT,
    session_id int NOT NULL,
    sender_role varchar(30) NOT NULL,
    sender_name varchar(150),
    content longtext NOT NULL,
    created_at datetime,
    CONSTRAINT PK_support_messages_message_id PRIMARY KEY (message_id),
    CONSTRAINT ERD_REF_support_messages_session_id FOREIGN KEY (session_id) REFERENCES support_sessions (session_id)
);

CREATE TABLE career_results (
    Id char(36) NOT NULL,
    UserId int NOT NULL,
    Kind varchar(30) NOT NULL,
    Title varchar(150) NOT NULL,
    ReportJson longtext NOT NULL,
    CreatedAt datetime(6) NOT NULL,
    CONSTRAINT PK_career_results PRIMARY KEY (Id),
    CONSTRAINT FK_career_results_users_UserId FOREIGN KEY (UserId) REFERENCES users (user_id) ON DELETE CASCADE
);

CREATE TABLE article_categories (
    category_id int NOT NULL AUTO_INCREMENT,
    name varchar(100),
    description longtext,
    CONSTRAINT PK_article_categories_category_id PRIMARY KEY (category_id)
);

CREATE TABLE article_tags (
    tag_id int NOT NULL AUTO_INCREMENT,
    name varchar(50),
    CONSTRAINT PK_article_tags_tag_id PRIMARY KEY (tag_id)
);

CREATE TABLE career_articles (
    article_id int NOT NULL AUTO_INCREMENT,
    title varchar(255),
    slug varchar(255),
    content longtext,
    summary varchar(1000),
    thumbnail_url varchar(500),
    category_id int,
    author_id int,
    author_name varchar(150),
    is_featured bit NOT NULL,
    status varchar(30),
    view_count int NOT NULL,
    created_at datetime,
    updated_at datetime,
    CONSTRAINT PK_career_articles_article_id PRIMARY KEY (article_id),
    CONSTRAINT ERD_REF_career_articles_category_id FOREIGN KEY (category_id) REFERENCES article_categories (category_id),
    CONSTRAINT ERD_REF_career_articles_author_id FOREIGN KEY (author_id) REFERENCES users (user_id)
);

CREATE TABLE article_category_map (
    article_id int NOT NULL,
    category_id int NOT NULL,
    CONSTRAINT PK_article_category_map_article_id PRIMARY KEY (article_id, category_id),
    CONSTRAINT ERD_REF_article_category_map_article_id FOREIGN KEY (article_id) REFERENCES career_articles (article_id),
    CONSTRAINT ERD_REF_article_category_map_category_id FOREIGN KEY (category_id) REFERENCES article_categories (category_id)
);

CREATE TABLE article_tag_map (
    article_id int NOT NULL,
    tag_id int NOT NULL,
    CONSTRAINT PK_article_tag_map_article_id PRIMARY KEY (article_id, tag_id),
    CONSTRAINT ERD_REF_article_tag_map_article_id FOREIGN KEY (article_id) REFERENCES career_articles (article_id),
    CONSTRAINT ERD_REF_article_tag_map_tag_id FOREIGN KEY (tag_id) REFERENCES article_tags (tag_id)
);
