import { NextRequest, NextResponse } from "next/server";
import { deleteSticker, updateStickerVisibility } from "@/lib/stickers-store";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const success = deleteSticker(id);
    if (!success) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete sticker" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = updateStickerVisibility(id, Boolean(body.isPublic));
    if (!updated) {
      return NextResponse.json({ error: "Sticker not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, sticker: updated });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update sticker" }, { status: 500 });
  }
}
