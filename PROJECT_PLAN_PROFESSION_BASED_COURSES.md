# 🏥 Profession-Based Course System Implementation Plan

## 📋 **Project Overview**
Transform the current course system to be profession-specific, where healthcare professionals select their specialty during onboarding and only see courses relevant to their profession.

## 🎯 **Core Requirements**
1. **User Onboarding**: Mandatory profession selection during signup
2. **Course Filtering**: Users only see courses for their profession
3. **Course Distribution**: 
   - Reading A & Listening: Split equally between professions (avoid cross-profession confusion)
   - Writing & Speaking: Profession-specific content
4. **Scalability**: Easy to add new professions in the future
5. **Starting Professions**: Nursing and Medicine (80% of target users)

## 📊 **Database Schema Changes**

### **User Model Updates**
```sql
ALTER TABLE "User" ADD COLUMN "profession" TEXT;
ALTER TABLE "User" ADD COLUMN "experienceLevel" TEXT DEFAULT 'beginner';
```

### **Course Model Updates**
```sql
ALTER TABLE "Course" ADD COLUMN "targetProfession" TEXT DEFAULT 'all';
```

### **Category Model Updates**
```sql
ALTER TABLE "Category" ADD COLUMN "profession" TEXT DEFAULT 'all';
```

### **Profession Enum Values**
- `nursing` - Nursing professionals
- `medicine` - Medical doctors
- `veterinary` - Veterinary professionals (future)
- `pharmacy` - Pharmacists (future)
- `physiotherapy` - Physiotherapists (future)
- `all` - Courses available to all professions

## 🎨 **Onboarding Flow Design**

### **Step 1: Profession Selection (Card-Based)**
```
┌─────────────────────┐  ┌─────────────────────┐
│   🩺 NURSING        │  │   ⚕️ MEDICINE       │
│                     │  │                     │
│ Specialized OET     │  │ Medical Doctor      │
│ for Nursing         │  │ Preparation         │
│ Professionals       │  │                     │
└─────────────────────┘  └─────────────────────┘
```

### **Step 2: Experience Level (Optional)**
```
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│ BEGINNER    │ │INTERMEDIATE │ │  ADVANCED   │
│  0-2 years  │ │  2-5 years  │ │   5+ years  │
└─────────────┘ └─────────────┘ └─────────────┘
```

### **Step 3: Confirmation & Dashboard Redirect**

## 📚 **Course Organization Strategy**

### **Reading A Courses**
- **Total**: 10 courses → Split 5 nursing, 5 medicine
- **Naming**: "Reading A - Medical Texts (Nursing)" vs "Reading A - Medical Texts (Medicine)"
- **Content**: Same difficulty, different profession context

### **Reading B&C Courses**
- **Nursing**: "Reading B&C - Nursing Scenarios"
- **Medicine**: "Reading B&C - Medical Cases"
- **Content**: Profession-specific scenarios and contexts

### **Listening Courses**
- **Total**: 10 courses → Split 5 nursing, 5 medicine
- **Naming**: "Listening - Healthcare Scenarios (Nursing)" vs "Listening - Healthcare Scenarios (Medicine)"
- **Content**: Same audio quality, different professional contexts

### **Writing Courses**
- **Nursing**: "Writing - Nursing Letters", "Writing - Patient Care Reports"
- **Medicine**: "Writing - Medical Reports", "Writing - Referral Letters"
- **Content**: Completely profession-specific

### **Speaking Courses**
- **Nursing**: "Speaking - Nursing Consultations", "Speaking - Patient Interactions"
- **Medicine**: "Speaking - Doctor-Patient Consultations", "Speaking - Medical Presentations"
- **Content**: Completely profession-specific

## 🛠️ **Implementation Phases**

### **✅ Phase 1: Remove Current Course Showcase**
- [x] Remove course showcase components
- [x] Update landing page with profession preview
- [x] Clean up course preview functionality
- [x] Commit changes for version control

### **✅ Phase 2: Database Schema Updates**
- [x] Update Prisma schema with profession fields
- [x] Create and run database migration
- [x] Update TypeScript types
- [x] Test database changes

### **✅ Phase 3: Onboarding Components**
- [x] Create ProfessionSelector component (card-based)
- [x] Create ExperienceSelector component
- [x] Create OnboardingProgress indicator
- [x] Create OnboardingComplete confirmation
- [x] Create API endpoint for onboarding completion
- [x] Integrate with middleware for onboarding enforcement

### **✅ Phase 4: Course Filtering Logic**
- [x] Update getCourses action to filter by profession
- [x] Update middleware to enforce onboarding completion
- [ ] Modify search page to show profession-specific courses
- [ ] Update dashboard to group by profession relevance

### **🔄 Phase 5: Course Data Management** (IN PROGRESS)
- [x] Simplify onboarding - remove experience levels (OET is single standard level)
- [x] Create course profession assignment script
- [x] Create medicine course creation script
- [ ] Run course profession assignment script
- [ ] Run medicine course creation script
- [ ] Test course filtering by profession
- [ ] Verify course visibility for different professions

### **🧪 Phase 6: Testing & Validation**
- [ ] Test onboarding flow end-to-end
- [ ] Verify course filtering works correctly
- [ ] Test dashboard displays profession-specific courses
- [ ] Validate no cross-profession course visibility
- [ ] Test user experience on mobile devices

### **🚀 Phase 7: Production Deployment**
- [ ] Deploy database migrations
- [ ] Update production environment variables
- [ ] Monitor user onboarding completion rates
- [ ] Gather user feedback on profession-specific content

## 📁 **File Structure Changes**

### **New Components**
```
app/
├── onboarding/
│   ├── page.tsx
│   └── _components/
│       ├── ProfessionSelector.tsx
│       ├── ExperienceSelector.tsx
│       ├── OnboardingProgress.tsx
│       └── OnboardingComplete.tsx
├── middleware.ts (updated)
└── actions/
    ├── get-courses.ts (updated)
    └── onboarding.ts (new)
```

### **Updated Files**
```
prisma/schema.prisma (profession fields)
actions/get-courses.ts (profession filtering)
app/(dashboard)/(routes)/search/page.tsx (profession filtering)
components/course-card.tsx (profession display)
```

## 🎯 **Success Criteria**

### **User Experience**
- [ ] Users complete onboarding in under 2 minutes
- [ ] Users only see courses relevant to their profession
- [ ] No confusion about course content relevance
- [ ] Smooth transition from onboarding to course access

### **Technical Requirements**
- [ ] Database supports multiple professions
- [ ] Course filtering is performant
- [ ] Easy to add new professions
- [ ] Backward compatibility maintained

### **Business Goals**
- [ ] Increased user engagement with relevant content
- [ ] Reduced user confusion and support tickets
- [ ] Clear path for expanding to new healthcare professions
- [ ] Improved conversion from signup to course completion

## 📈 **Future Expansion Plan**

### **Additional Professions**
1. **Veterinary** - Animal healthcare professionals
2. **Pharmacy** - Pharmacists and pharmacy technicians
3. **Physiotherapy** - Physical therapists
4. **Dentistry** - Dental professionals
5. **Optometry** - Eye care professionals

### **Expansion Process**
1. Add new profession to enum values
2. Create profession-specific course content
3. Update onboarding cards
4. Test profession-specific filtering
5. Deploy and monitor

## 🔧 **Technical Notes**

### **Database Considerations**
- Use TEXT fields for flexibility in profession values
- Index profession fields for query performance
- Maintain referential integrity with foreign keys

### **Performance Optimizations**
- Cache profession-specific course lists
- Optimize database queries with proper indexing
- Implement pagination for large course lists

### **Security Considerations**
- Validate profession values on server-side
- Prevent users from accessing other profession's courses
- Audit trail for profession changes

---

## 📝 **Progress Tracking**

**Last Updated**: 2025-01-12
**Current Phase**: Phase 5 - Course Data Management
**Next Milestone**: Update existing courses with profession targeting and test complete user flow
**Estimated Completion**: 1-2 days for course data setup and testing

## 🎉 **Major Progress Completed**

### **✅ Core Infrastructure Complete**
- **Database Schema**: All profession fields added and migrated
- **Onboarding Flow**: Complete card-based UI with 3-step process
- **Course Filtering**: Profession-based filtering implemented
- **Middleware**: Automatic onboarding enforcement
- **API Endpoints**: Onboarding completion handling

### **🎯 Immediate Next Steps**
1. **Test Onboarding Flow**: Sign up new user and verify complete flow
2. **Update Course Data**: Mark existing courses with profession targeting
3. **Test Course Filtering**: Verify users only see their profession's courses
4. **Create Test Courses**: Add sample nursing and medicine courses for testing

---

*This plan will be updated as implementation progresses. Each completed phase will be marked with ✅ and new requirements will be added as discovered.*
