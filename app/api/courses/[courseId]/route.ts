import { auth } from "@clerk/nextjs/server";
import { NextResponse, NextRequest } from "next/server";

import { db } from "@/lib/db";

const ALLOWED_COURSE_FIELDS = [
  "title",
  "description",
  "imageUrl",
  "price",
  "categoryId",
  "targetProfession",
] as const;

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { userId } = await auth();
    const { courseId } = await params;
    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const course = await db.course.findUnique({
      where: {
        id: courseId,
        userId: userId,
      },
      include: {
        chapters: {
          include: {
            muxData: true,
          },
        },
      },
    });

    if (!course) {
      return new NextResponse("Not found", { status: 404 });
    }

    const deletedCourse = await db.course.delete({
      where: {
        id: courseId,
      },
    });

    return NextResponse.json(deletedCourse);
  } catch (error) {
    console.log("[COURSE_ID_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { userId } = await auth();
    const { courseId } = await params;
    const rawValues = await req.json();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const updateData: Record<string, unknown> = {};
    for (const key of ALLOWED_COURSE_FIELDS) {
      if (key in rawValues) {
        updateData[key] = rawValues[key];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return new NextResponse("No valid fields to update", { status: 400 });
    }

    const course = await db.course.update({
      where: {
        id: courseId,
        userId,
      },
      data: updateData,
    });

    return NextResponse.json(course);
  } catch (error) {
    console.log("[COURSE_ID_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
