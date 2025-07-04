export function CourseShowcaseSkeleton() {
  return (
    <section id="courses" className="py-20 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <div className="h-10 bg-gray-200 rounded-lg w-80 mx-auto mb-4 animate-pulse"></div>
          <div className="h-6 bg-gray-200 rounded-lg w-96 mx-auto animate-pulse"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Image Skeleton */}
              <div className="aspect-video bg-gray-200 animate-pulse"></div>
              
              {/* Content Skeleton */}
              <div className="p-6">
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-2 animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded w-full mb-1 animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3 mb-4 animate-pulse"></div>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                </div>
                
                <div className="h-10 bg-gray-200 rounded-lg w-full animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <div className="h-4 bg-gray-200 rounded w-64 mx-auto mb-4 animate-pulse"></div>
          <div className="h-12 bg-gray-200 rounded-lg w-32 mx-auto animate-pulse"></div>
        </div>
      </div>
    </section>
  );
}
